import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/ui/feed/trailer_stage_stub.dart'
    if (dart.library.js_interop) 'package:netflickers/ui/feed/trailer_stage_web.dart'
    as stage;

/// Plays a direct trailer, or embeds an official YouTube player on the web.
/// Netflix URLs are never loaded here.
class TrailerStage extends StatelessWidget {
  const TrailerStage({
    required this.movie,
    required this.active,
    this.muted = true,
    super.key,
  });

  final Movie movie;
  final bool active;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    return stage.buildTrailerStage(movie: movie, active: active, muted: muted);
  }
}
