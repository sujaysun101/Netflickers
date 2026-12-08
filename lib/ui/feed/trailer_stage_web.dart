import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/ui/widgets/common.dart';
import 'package:video_player/video_player.dart';
import 'package:web/web.dart' as web;

Widget buildTrailerStage({
  required Movie movie,
  required bool active,
  bool muted = true,
}) {
  return _WebTrailerStage(movie: movie, active: active, muted: muted);
}

class _WebTrailerStage extends StatelessWidget {
  const _WebTrailerStage({
    required this.movie,
    required this.active,
    required this.muted,
  });

  final Movie movie;
  final bool active;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    final art = PosterImage(url: movie.backdropUrl ?? movie.posterUrl);
    if (!active) {
      return art;
    }
    if (movie.hasDirectTrailer) {
      return _FileTrailer(url: movie.trailerUrl!, fallback: art, muted: muted);
    }
    final youtubeKey = movie.playableYoutubeKey;
    if (youtubeKey != null) {
      return _YouTubeEmbed(videoId: youtubeKey, fallback: art);
    }
    return art;
  }
}

class _FileTrailer extends StatefulWidget {
  const _FileTrailer({
    required this.url,
    required this.fallback,
    required this.muted,
  });

  final String url;
  final Widget fallback;
  final bool muted;

  @override
  State<_FileTrailer> createState() => _FileTrailerState();
}

class _FileTrailerState extends State<_FileTrailer> {
  VideoPlayerController? _controller;
  var _failed = false;
  var _token = 0;

  @override
  void initState() {
    super.initState();
    unawaited(_start());
  }

  @override
  void didUpdateWidget(covariant _FileTrailer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url) {
      unawaited(_restart());
      return;
    }
    if (oldWidget.muted != widget.muted) {
      _controller?.setVolume(widget.muted ? 0 : 1);
    }
  }

  @override
  void dispose() {
    _token++;
    _controller?.dispose();
    super.dispose();
  }

  Future<void> _restart() async {
    final previous = _controller;
    _controller = null;
    _token++;
    await previous?.dispose();
    if (mounted) {
      setState(() => _failed = false);
      await _start();
    }
  }

  Future<void> _start() async {
    final token = ++_token;
    final controller = VideoPlayerController.networkUrl(Uri.parse(widget.url));
    try {
      await controller.initialize();
      await controller.setLooping(true);
      await controller.setVolume(widget.muted ? 0 : 1);
      await controller.play();
      if (!mounted || token != _token) {
        await controller.dispose();
        return;
      }
      setState(() {
        _controller = controller;
        _failed = false;
      });
    } catch (_) {
      await controller.dispose();
      if (!mounted || token != _token) {
        return;
      }
      setState(() => _failed = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    return Stack(
      fit: StackFit.expand,
      children: [
        widget.fallback,
        if (controller != null && controller.value.isInitialized)
          FittedBox(
            fit: BoxFit.cover,
            child: SizedBox(
              width: controller.value.size.width,
              height: controller.value.size.height,
              child: VideoPlayer(controller),
            ),
          ),
        if (controller == null && !_failed)
          const Center(child: CircularProgressIndicator()),
        if (_failed)
          const ColoredBox(
            color: Color(0xFF141418),
            child: CenterMessage(
              icon: Icons.videocam_off_outlined,
              title: 'Trailer unavailable',
              detail: 'This preview could not be played in the browser.',
            ),
          ),
      ],
    );
  }
}

class _YouTubeEmbed extends StatelessWidget {
  const _YouTubeEmbed({required this.videoId, required this.fallback});

  final String videoId;
  final Widget fallback;

  @override
  Widget build(BuildContext context) {
    final src =
        'https://www.youtube-nocookie.com/embed/$videoId'
        '?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1';
    return Stack(
      fit: StackFit.expand,
      children: [
        fallback,
        HtmlElementView.fromTagName(
          tagName: 'iframe',
          onElementCreated: (Object element) {
            final iframe = element as web.HTMLIFrameElement;
            iframe
              ..src = src
              ..allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
              ..allowFullscreen = true
              ..referrerPolicy = 'strict-origin-when-cross-origin'
              ..title = 'Trailer';
            iframe.style
              ..setProperty('border', '0')
              ..setProperty('width', '100%')
              ..setProperty('height', '100%')
              ..setProperty('pointer-events', 'none');
          },
        ),
      ],
    );
  }
}
