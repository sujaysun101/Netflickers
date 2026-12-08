import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

class PhoneFrame extends StatelessWidget {
  const PhoneFrame({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFF030304),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: ColoredBox(
            color: Theme.of(context).scaffoldBackgroundColor,
            child: child,
          ),
        ),
      ),
    );
  }
}

class AppShell extends StatelessWidget {
  const AppShell({required this.child, super.key});

  final Widget child;

  static const _destinations = <_Destination>[
    _Destination('/', 'Feed', Icons.play_circle_outline, Icons.play_circle),
    _Destination(
      '/discover',
      'Discover',
      Icons.explore_outlined,
      Icons.explore,
    ),
    _Destination(
      '/watchlist',
      'Watchlist',
      Icons.bookmark_border,
      Icons.bookmark,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    final selected = _indexFor(location);
    final background = Theme.of(context).scaffoldBackgroundColor;
    return PhoneFrame(
      child: Scaffold(
        backgroundColor: background,
        body: child,
        bottomNavigationBar: NavigationBar(
          selectedIndex: selected,
          onDestinationSelected: (index) =>
              context.go(_destinations[index].path),
          destinations: [
            for (final destination in _destinations)
              NavigationDestination(
                icon: Icon(destination.icon),
                selectedIcon: Icon(destination.selectedIcon),
                label: destination.label,
              ),
          ],
        ),
      ),
    );
  }

  int _indexFor(String location) {
    if (location.startsWith('/discover')) {
      return 1;
    }
    if (location.startsWith('/watchlist')) {
      return 2;
    }
    return 0;
  }
}

class _Destination {
  const _Destination(this.path, this.label, this.icon, this.selectedIcon);

  final String path;
  final String label;
  final IconData icon;
  final IconData selectedIcon;
}
