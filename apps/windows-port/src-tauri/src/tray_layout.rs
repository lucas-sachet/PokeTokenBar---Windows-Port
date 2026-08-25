/// Places the overlay just above a tray icon, clamped to the top of the screen.
pub fn overlay_anchor(icon_x: i32, icon_y: i32, overlay_height: u32) -> (i32, i32) {
    let gap = 8;
    let y = icon_y - overlay_height as i32 - gap;
    (icon_x, y.max(0))
}

#[cfg(test)]
mod tests {
    use super::overlay_anchor;

    #[test]
    fn places_overlay_above_the_tray_icon() {
        assert_eq!(overlay_anchor(1400, 1040, 200), (1400, 832));
    }

    #[test]
    fn does_not_place_overlay_above_the_screen() {
        assert_eq!(overlay_anchor(8, 20, 200), (8, 0));
    }
}
