import 'package:flutter/gestures.dart';
import 'package:material_ui/material_ui.dart';

ThemeData buildNetflickersTheme() {
  const background = Color(0xFF070709);
  const surface = Color(0xFF141418);
  final scheme = ColorScheme.fromSeed(
    seedColor: const Color(0xFFE50914),
    brightness: Brightness.dark,
  );
  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: background,
    canvasColor: background,
    appBarTheme: const AppBarTheme(
      backgroundColor: background,
      foregroundColor: Colors.white,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: surface,
      indicatorColor: scheme.primary.withValues(alpha: 0.22),
      labelTextStyle: WidgetStateProperty.all(
        const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
}

/// Lets a mouse drag the vertical trailer pages the way a finger swipe does.
class NetflickersScrollBehavior extends MaterialScrollBehavior {
  const NetflickersScrollBehavior();

  @override
  Set<PointerDeviceKind> get dragDevices => const {
    PointerDeviceKind.touch,
    PointerDeviceKind.mouse,
    PointerDeviceKind.stylus,
    PointerDeviceKind.trackpad,
    PointerDeviceKind.unknown,
  };
}
