mod companion_host;
mod tray;
mod tray_layout;

#[tauri::command]
fn refresh_companion() -> Result<serde_json::Value, String> {
    companion_host::refresh_companion_snapshot()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![refresh_companion])
        .setup(|app| tray::install(app))
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
