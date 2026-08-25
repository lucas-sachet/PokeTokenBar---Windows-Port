mod companion_host;

#[tauri::command]
fn refresh_companion() -> Result<serde_json::Value, String> {
    companion_host::refresh_companion_snapshot()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![refresh_companion])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
