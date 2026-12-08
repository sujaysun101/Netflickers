import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/router.dart';
import 'package:netflickers/theme.dart';

class NetflickersApp extends ConsumerWidget {
  const NetflickersApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: 'Netflickers',
      debugShowCheckedModeBanner: false,
      theme: buildNetflickersTheme(),
      scrollBehavior: const NetflickersScrollBehavior(),
      routerConfig: ref.watch(routerProvider),
    );
  }
}
