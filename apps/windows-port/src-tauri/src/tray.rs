use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, Position,
};

use crate::overlay_size;

fn position_xy(position: Position) -> (i32, i32) {
    match position {
        Position::Physical(physical) => (physical.x, physical.y),
        Position::Logical(logical) => (logical.x as i32, logical.y as i32),
    }
}

pub fn install(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let show = MenuItemBuilder::with_id("show", "Show companion").build(app)?;
    let hide = MenuItemBuilder::with_id("hide", "Hide companion").build(app)?;
    let settings = MenuItemBuilder::with_id("settings", "Settings").build(app)?;
    let quit = MenuItemBuilder::with_id("quit", "Quit").build(app)?;
    let menu = MenuBuilder::new(app)
        .items(&[&show, &hide, &settings, &quit])
        .build()?;
    let mut tray = TrayIconBuilder::new()
        .menu(&menu)
        .show_menu_on_left_click(false)
        .tooltip("PokeTokenBar")
        .on_menu_event(|app, event| match event.id().as_ref() {
            "show" => {
                let _ = overlay_size::set_overlay_shown(app, true, None);
            }
            "hide" => {
                let _ = overlay_size::set_overlay_shown(app, false, None);
            }
            "settings" => {
                if let Some(window) = app.get_webview_window("settings") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                rect,
                ..
            } = event
            {
                let (icon_x, icon_y) = position_xy(rect.position);
                overlay_size::toggle_overlay_from_tray(tray.app_handle(), icon_x, icon_y);
            }
        });
    if let Some(icon) = app.default_window_icon().cloned() {
        tray = tray.icon(icon);
    }
    tray.build(app)?;
    Ok(())
}
