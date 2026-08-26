//! Read Cursor `state.vscdb` `ItemTable` read-only. Never write, never log the token.

use rusqlite::{Connection, OpenFlags};
use std::path::{Path, PathBuf};

pub const CURSOR_ACCESS_TOKEN_ENVIRONMENT: &str = "PTB_CURSOR_ACCESS_TOKEN";
const ACCESS_TOKEN_KEY: &str = "cursorAuth/accessToken";

pub fn default_cursor_state_database_path(app_data_directory: &str) -> PathBuf {
    Path::new(app_data_directory)
        .join("Cursor")
        .join("User")
        .join("globalStorage")
        .join("state.vscdb")
}

pub fn resolve_cursor_state_database_path() -> Result<PathBuf, String> {
    if let Ok(override_path) = std::env::var("PTB_CURSOR_STATE_DB") {
        let trimmed = override_path.trim();
        if !trimmed.is_empty() {
            return Ok(PathBuf::from(trimmed));
        }
    }
    let app_data_directory = std::env::var("APPDATA").map_err(|_| {
        "APPDATA is not set; cannot locate Cursor state.vscdb".to_string()
    })?;
    if app_data_directory.trim().is_empty() {
        return Err("APPDATA is not set; cannot locate Cursor state.vscdb".into());
    }
    Ok(default_cursor_state_database_path(&app_data_directory))
}

fn open_item_table_read_only(database_path: &Path) -> Result<Connection, String> {
    let flags = OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_URI;
    let uri = format!("file:{}?mode=ro", database_path.to_string_lossy().replace('\\', "/"));
    let connection = Connection::open_with_flags(uri, flags).map_err(|error| error.to_string())?;
    connection
        .pragma_update(None, "query_only", true)
        .map_err(|error| error.to_string())?;
    Ok(connection)
}

pub fn read_cursor_access_token(database_path: &Path) -> Result<String, String> {
    if !database_path.is_file() {
        return Err("Cursor state.vscdb was not found".into());
    }
    let connection = open_item_table_read_only(database_path)?;
    let mut statement = connection
        .prepare("SELECT value FROM ItemTable WHERE key = ?1 LIMIT 1")
        .map_err(|error| error.to_string())?;
    let bytes = match statement.query_row([ACCESS_TOKEN_KEY], |row| {
        Ok(match row.get_ref(0)? {
            rusqlite::types::ValueRef::Text(text) => text.to_vec(),
            rusqlite::types::ValueRef::Blob(blob) => blob.to_vec(),
            _ => Vec::new(),
        })
    }) {
        Ok(bytes) => bytes,
        Err(rusqlite::Error::QueryReturnedNoRows) => {
            return Err("Cursor access token was not found".into())
        }
        Err(error) => return Err(error.to_string()),
    };
    let token = std::str::from_utf8(&bytes).map_err(|_| "Cursor access token was not found".to_string())?;
    if token.is_empty() {
        return Err("Cursor access token was not found".into());
    }
    Ok(token.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn unique_database(token: Option<&str>) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("time")
            .as_nanos();
        let directory = std::env::temp_dir().join(format!(
            "ptb-itemtable-{}-{}",
            nanos,
            std::process::id()
        ));
        std::fs::create_dir_all(&directory).expect("temp dir");
        let database_path = directory.join("state.vscdb");
        let connection = Connection::open(&database_path).expect("create sqlite");
        connection
            .execute(
                "CREATE TABLE ItemTable (key TEXT PRIMARY KEY, value BLOB)",
                [],
            )
            .expect("create ItemTable");
        if let Some(token) = token {
            connection
                .execute(
                    "INSERT INTO ItemTable (key, value) VALUES (?1, ?2)",
                    rusqlite::params![ACCESS_TOKEN_KEY, token],
                )
                .expect("insert token");
        }
        drop(connection);
        database_path
    }

    #[test]
    fn default_path_joins_appdata_to_cursor_global_storage() {
        let located = default_cursor_state_database_path(r"D:\FakeAppData");
        assert_eq!(
            located,
            PathBuf::from(r"D:\FakeAppData\Cursor\User\globalStorage\state.vscdb")
        );
    }

    #[test]
    fn reads_access_token_from_item_table() {
        let database_path = unique_database(Some("fixture-access-token-not-real"));
        let token = read_cursor_access_token(&database_path).expect("token");
        assert_eq!(token, "fixture-access-token-not-real");
    }

    #[test]
    fn missing_key_is_an_auth_error() {
        let database_path = unique_database(None);
        let error = read_cursor_access_token(&database_path).expect_err("missing");
        assert_eq!(error, "Cursor access token was not found");
    }

    #[test]
    fn empty_token_is_an_auth_error() {
        let database_path = unique_database(Some(""));
        let error = read_cursor_access_token(&database_path).expect_err("empty");
        assert_eq!(error, "Cursor access token was not found");
    }

    #[test]
    fn missing_file_is_a_not_found_error() {
        let error = read_cursor_access_token(Path::new(r"D:\missing\state.vscdb")).expect_err("file");
        assert_eq!(error, "Cursor state.vscdb was not found");
    }

    #[test]
    fn read_only_connection_rejects_writes() {
        let database_path = unique_database(Some("fixture-access-token-not-real"));
        let connection = open_item_table_read_only(&database_path).expect("open");
        let write = connection.execute(
            "INSERT INTO ItemTable (key, value) VALUES ('other', 'nope')",
            [],
        );
        assert!(write.is_err());
    }
}
