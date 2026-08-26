//! Runs the TypeScript companion host (`dist/src/main.js`) for refresh.
//! Cursor `ItemTable` is read here with rusqlite (read-only). The host receives the
//! token through `PTB_CURSOR_ACCESS_TOKEN` and must not open `state.vscdb`.

use std::path::{Path, PathBuf};
use std::process::Command;

use crate::cursor_item_table::{
    read_cursor_access_token, resolve_cursor_state_database_path, CURSOR_ACCESS_TOKEN_ENVIRONMENT,
};

pub fn parse_companion_stdout(stdout: &[u8]) -> Result<serde_json::Value, String> {
    let text = std::str::from_utf8(stdout).map_err(|error| error.to_string())?;
    serde_json::from_str(text.trim()).map_err(|error| error.to_string())
}

fn windows_port_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .expect("src-tauri must live under apps/windows-port")
        .to_path_buf()
}

fn companion_host_script() -> PathBuf {
    windows_port_root().join("dist/src/main.js")
}

pub fn refresh_companion_snapshot() -> Result<serde_json::Value, String> {
    let script = companion_host_script();
    if !script.exists() {
        return Err("companion host is not built; run tsc in apps/windows-port".into());
    }

    let database_path = resolve_cursor_state_database_path()?;
    let access_token = read_cursor_access_token(&database_path)?;

    let output = Command::new("node")
        .arg(&script)
        .current_dir(windows_port_root())
        .env(CURSOR_ACCESS_TOKEN_ENVIRONMENT, access_token)
        .output()
        .map_err(|error| error.to_string())?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(stderr.trim().to_string());
    }

    parse_companion_stdout(&output.stdout)
}

#[cfg(test)]
mod tests {
    use super::parse_companion_stdout;

    #[test]
    fn parses_token_progress_from_host_json() {
        let stdout = br#"{
          "progress": {
            "totalTokens": 209379466,
            "xp": 2319668,
            "level": 0,
            "currentLevelXp": 2319668,
            "nextLevelXp": 5000000,
            "progressPercent": 46,
            "tokensToNext": 2680332
          },
          "growth": {
            "usedSinceInstall": 2319668,
            "eggUsage": 2319668
          },
          "events": []
        }"#;

        let snapshot = parse_companion_stdout(stdout).expect("valid companion JSON");
        assert_eq!(snapshot["progress"]["xp"], 2_319_668);
        assert_eq!(snapshot["progress"]["progressPercent"], 46);
        assert!(snapshot["growth"]["active"].is_null());
    }
}
