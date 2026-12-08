import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/ui/widgets/common.dart';

/// Used by tests and non-web builds. Playback lives in the web implementation.
Widget buildTrailerStage({
  required Movie movie,
  required bool active,
  bool muted = true,
}) {
  return Stack(
    fit: StackFit.expand,
    children: [
      PosterImage(url: movie.backdropUrl ?? movie.posterUrl),
      if (active &&
          (movie.hasDirectTrailer || movie.playableYoutubeKey != null))
        const Align(
          alignment: Alignment.center,
          child: Icon(Icons.play_circle_fill, size: 72, color: Colors.white70),
        ),
    ],
  );
}
