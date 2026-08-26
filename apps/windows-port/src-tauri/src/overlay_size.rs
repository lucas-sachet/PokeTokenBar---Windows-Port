use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Emitter, LogicalSize, Manager, PhysicalPosition, Position, Size};

use crate::tray_layout::overlay_show_position;

pub const OVERLAY_SPRITE_SIZE_EVENT: &str = "companion-overlay-sprite-size";
const OVERLAY_WINDOW_LABEL: &str = "overlay";
const DEFAULT_SPRITE_SIZE: u32 = 80;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OverlayWindowSize {
    pub width: f64,
    pub height: f64,
    pub sprite_size: u32,
    #[serde(default)]
    pub x: Option<i32>,
    #[serde(default)]
    pub y: Option<i32>,
    #[serde(default)]
    pub visible: bool,
}

pub struct OverlaySizeState(pub Mutex<OverlayWindowSize>);

fn default_overlay_window_size() -> OverlayWindowSize {
    OverlayWindowSize {
        width: 312.0,
        height: 116.0,
        sprite_size: DEFAULT_SPRITE_SIZE,
        x: None,
        y: None,
        visible: false,
    }
}

impl Default for OverlaySizeState {
    fn default() -> Self {
        Self(Mutex::new(default_overlay_window_size()))
    }
}

pub fn overlay_size_file_path() -> Option<PathBuf> {
    let roaming = std::env::var("APPDATA").ok()?.trim().to_string();
    if roaming.is_empty() {
        return None;
    }
    Some(
        PathBuf::from(roaming)
            .join("PokeTokenBar")
            .join("overlay-window.json"),
    )
}

pub fn parse_overlay_window_size(raw: &str) -> Option<OverlayWindowSize> {
    let parsed: OverlayWindowSize = serde_json::from_str(raw).ok()?;
    if !is_valid_overlay_window_size(&parsed) {
        return None;
    }
    Some(parsed)
}

pub fn is_valid_overlay_window_size(size: &OverlayWindowSize) -> bool {
    size.width >= 200.0
        && size.width <= 800.0
        && size.height >= 64.0
        && size.height <= 400.0
        && size.sprite_size >= 48
        && size.sprite_size <= 192
}

pub fn saved_overlay_origin(size: &OverlayWindowSize) -> Option<(i32, i32)> {
    Some((size.x?, size.y?))
}

fn persist(size: &OverlayWindowSize) {
    let Some(path) = overlay_size_file_path() else {
        return;
    };
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(raw) = serde_json::to_string(size) {
        let _ = fs::write(path, raw);
    }
}

fn current_size(app: &tauri::AppHandle) -> OverlayWindowSize {
    app.state::<OverlaySizeState>()
        .0
        .lock()
        .map(|size| size.clone())
        .unwrap_or_else(|_| default_overlay_window_size())
}

fn store_size(app: &tauri::AppHandle, size: OverlayWindowSize) {
    if let Ok(mut current) = app.state::<OverlaySizeState>().0.lock() {
        *current = size.clone();
    }
    persist(&size);
}

pub fn load_saved_overlay_window_size() -> Option<OverlayWindowSize> {
    let path = overlay_size_file_path()?;
    let raw = fs::read_to_string(path).ok()?;
    parse_overlay_window_size(&raw)
}

fn merge_layout(incoming: OverlayWindowSize, existing: OverlayWindowSize) -> OverlayWindowSize {
    OverlayWindowSize {
        width: incoming.width,
        height: incoming.height,
        sprite_size: incoming.sprite_size,
        x: incoming.x.or(existing.x),
        y: incoming.y.or(existing.y),
        visible: existing.visible,
    }
}

pub fn apply_overlay_window_size(
    app: &tauri::AppHandle,
    size: OverlayWindowSize,
) -> Result<u32, String> {
    if !is_valid_overlay_window_size(&size) {
        return Err("overlay size is out of range".into());
    }
    let merged = merge_layout(size, current_size(app));
    let Some(overlay) = app.get_webview_window(OVERLAY_WINDOW_LABEL) else {
        store_size(app, merged.clone());
        return Ok(merged.sprite_size);
    };
    overlay
        .set_size(Size::Logical(LogicalSize::new(merged.width, merged.height)))
        .map_err(|error| error.to_string())?;
    let _ = overlay.emit(OVERLAY_SPRITE_SIZE_EVENT, merged.sprite_size);
    store_size(app, merged.clone());
    Ok(merged.sprite_size)
}

pub fn record_overlay_origin(app: &tauri::AppHandle, x: i32, y: i32) {
    let mut size = current_size(app);
    size.x = Some(x);
    size.y = Some(y);
    store_size(app, size);
}

pub fn set_overlay_shown(
    app: &tauri::AppHandle,
    visible: bool,
    tray_icon: Option<(i32, i32)>,
) -> Result<(), String> {
    let Some(overlay) = app.get_webview_window(OVERLAY_WINDOW_LABEL) else {
        return Ok(());
    };
    let mut size = current_size(app);
    if visible {
        let height = overlay.outer_size().map(|outer| outer.height).unwrap_or(200);
        if let Some((icon_x, icon_y)) = tray_icon {
            let (x, y) = overlay_show_position(saved_overlay_origin(&size), icon_x, icon_y, height);
            let _ = overlay.set_position(Position::Physical(PhysicalPosition::new(x, y)));
            size.x = Some(x);
            size.y = Some(y);
        } else if let Some((x, y)) = saved_overlay_origin(&size) {
            let _ = overlay.set_position(Position::Physical(PhysicalPosition::new(x, y)));
        }
        overlay.show().map_err(|error| error.to_string())?;
        let _ = overlay.set_focus();
        size.visible = true;
    } else {
        overlay.hide().map_err(|error| error.to_string())?;
        size.visible = false;
    }
    store_size(app, size);
    Ok(())
}

pub fn toggle_overlay_from_tray(app: &tauri::AppHandle, icon_x: i32, icon_y: i32) {
    let visible = app
        .get_webview_window(OVERLAY_WINDOW_LABEL)
        .and_then(|window| window.is_visible().ok())
        .unwrap_or(false);
    let _ = set_overlay_shown(app, !visible, Some((icon_x, icon_y)));
}

#[tauri::command]
pub fn set_overlay_size(
    app: tauri::AppHandle,
    width: f64,
    height: f64,
    sprite_size: u32,
) -> Result<u32, String> {
    apply_overlay_window_size(
        &app,
        OverlayWindowSize {
            width,
            height,
            sprite_size,
            x: None,
            y: None,
            visible: false,
        },
    )
}

#[tauri::command]
pub fn get_overlay_sprite_size(state: tauri::State<OverlaySizeState>) -> u32 {
    state
        .0
        .lock()
        .map(|size| size.sprite_size)
        .unwrap_or(DEFAULT_SPRITE_SIZE)
}

#[tauri::command]
pub fn get_overlay_visible(state: tauri::State<OverlaySizeState>) -> bool {
    state.0.lock().map(|size| size.visible).unwrap_or(false)
}

#[tauri::command]
pub fn set_overlay_visible(app: tauri::AppHandle, visible: bool) -> Result<(), String> {
    set_overlay_shown(&app, visible, None)
}

pub fn restore_overlay_window(app: &tauri::AppHandle) {
    let Some(saved) = load_saved_overlay_window_size() else {
        return;
    };
    let visible = saved.visible;
    let _ = apply_overlay_window_size(app, saved);
    let _ = set_overlay_shown(app, visible, None);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_the_default_overlay_window() {
        assert!(is_valid_overlay_window_size(&OverlayWindowSize {
            width: 312.0,
            height: 116.0,
            sprite_size: 80,
            x: None,
            y: None,
            visible: false,
        }));
    }

    #[test]
    fn rejects_a_companion_sized_window_as_overlay_chrome() {
        assert!(!is_valid_overlay_window_size(&OverlayWindowSize {
            width: 360.0,
            height: 520.0,
            sprite_size: 80,
            x: None,
            y: None,
            visible: false,
        }));
    }

    #[test]
    fn parse_ignores_corrupt_overlay_size_files() {
        assert_eq!(parse_overlay_window_size("{"), None);
        assert_eq!(
            parse_overlay_window_size(r#"{"width":10,"height":10,"spriteSize":80}"#),
            None
        );
    }

    #[test]
    fn parse_reads_saved_overlay_layout() {
        let parsed = parse_overlay_window_size(r#"{"width":424,"height":228,"spriteSize":192}"#)
            .expect("valid overlay size");
        assert_eq!(parsed.sprite_size, 192);
        assert_eq!(parsed.width, 424.0);
        assert_eq!(parsed.visible, false);
    }

    #[test]
    fn parse_reads_dragged_origin_and_visibility() {
        let parsed = parse_overlay_window_size(
            r#"{"width":312,"height":116,"spriteSize":80,"x":40,"y":80,"visible":true}"#,
        )
        .expect("valid overlay size");
        assert_eq!(saved_overlay_origin(&parsed), Some((40, 80)));
        assert!(parsed.visible);
    }

    #[test]
    fn resize_keeps_dragged_origin_and_visibility() {
        let merged = merge_layout(
            OverlayWindowSize {
                width: 424.0,
                height: 228.0,
                sprite_size: 192,
                x: None,
                y: None,
                visible: false,
            },
            OverlayWindowSize {
                width: 312.0,
                height: 116.0,
                sprite_size: 80,
                x: Some(40),
                y: Some(80),
                visible: true,
            },
        );
        assert_eq!(saved_overlay_origin(&merged), Some((40, 80)));
        assert!(merged.visible);
        assert_eq!(merged.sprite_size, 192);
    }
}
