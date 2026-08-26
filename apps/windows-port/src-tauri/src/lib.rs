mod companion_host;
mod cursor_item_table;
mod overlay_size;
mod tray;
mod tray_layout;

use tauri::Manager;

#[tauri::command]
fn refresh_companion() -> Result<serde_json::Value, String> {
    companion_host::refresh_companion_snapshot()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .manage(overlay_size::OverlaySizeState::default())
        .invoke_handler(tauri::generate_handler![
            refresh_companion,
            overlay_size::set_overlay_size,
            overlay_size::get_overlay_sprite_size,
            overlay_size::set_overlay_visible,
            overlay_size::get_overlay_visible
        ])
        .setup(|app| {
            overlay_size::restore_overlay_window(app.handle());
            tray::install(app)
        })
        .on_window_event(|window, event| {
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    api.prevent_close();
                    if window.label() == "overlay" {
                        let _ = overlay_size::set_overlay_shown(window.app_handle(), false, None);
                    } else {
                        let _ = window.hide();
                    }
                }
                tauri::WindowEvent::Moved(position) => {
                    if window.label() == "overlay" && window.is_visible().unwrap_or(false) {
                        overlay_size::record_overlay_origin(
                            window.app_handle(),
                            position.x,
                            position.y,
                        );
                    }
                }
                tauri::WindowEvent::Resized(_) => {
                    if window.label() != "overlay" && window.is_minimized().unwrap_or(false) {
                        let _ = window.hide();
                        let _ = window.unminimize();
                    }
                }
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
