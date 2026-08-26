/// Places the overlay just above a tray icon, clamped to the top of the screen.
pub fn overlay_anchor(icon_x: i32, icon_y: i32, overlay_height: u32) -> (i32, i32) {
    let gap = 8;
    let y = icon_y - overlay_height as i32 - gap;
    (icon_x, y.max(0))
}

/// Dragged companion keeps its last origin. First show (no origin yet) sits above the tray icon.
pub fn overlay_show_position(
    saved_origin: Option<(i32, i32)>,
    icon_x: i32,
    icon_y: i32,
    overlay_height: u32,
) -> (i32, i32) {
    saved_origin.unwrap_or_else(|| overlay_anchor(icon_x, icon_y, overlay_height))
}

#[cfg(test)]
mod tests {
    use super::{overlay_anchor, overlay_show_position};

    #[test]
    fn places_overlay_above_the_tray_icon() {
        assert_eq!(overlay_anchor(1400, 1040, 200), (1400, 832));
    }

    #[test]
    fn does_not_place_overlay_above_the_screen() {
        assert_eq!(overlay_anchor(8, 20, 200), (8, 0));
    }

    #[test]
    fn dragged_origin_wins_over_the_tray_icon() {
        assert_eq!(
            overlay_show_position(Some((40, 80)), 1400, 1040, 200),
            (40, 80)
        );
    }

    #[test]
    fn missing_origin_uses_the_tray_icon() {
        assert_eq!(
            overlay_show_position(None, 1400, 1040, 200),
            overlay_anchor(1400, 1040, 200)
        );
    }
}
