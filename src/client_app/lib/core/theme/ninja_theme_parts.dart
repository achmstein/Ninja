import 'package:flutter/material.dart';
import 'ninja_theme.dart';

/// The type scale, one for every page (client_web's theme.css @theme): each
/// step is a job, not a size. Headings grow with the style's heading scale.
/// No family and no colour here: AppText and [BuildContext.localeText] set
/// the face, the text's place its ink.
@immutable
class NinjaTypography {
  /// A page's name, a sheet's (28 px at the Ninja heading scale)
  final TextStyle title;

  /// A section, a menu category, a card's title (20 px)
  final TextStyle headline;

  /// An item, a row's bold value
  final TextStyle name;

  /// Labels and what is read
  final TextStyle body;

  /// What a thing is, under its name
  final TextStyle note;

  /// Small details, prices in pills, meta
  final TextStyle caption;

  /// Badges only
  final TextStyle micro;

  /// The one big number a card is about
  final TextStyle display;
  final TextStyle displayLg;

  const NinjaTypography({
    required this.title,
    required this.headline,
    required this.name,
    required this.body,
    required this.note,
    required this.caption,
    required this.micro,
    required this.display,
    required this.displayLg,
  });

  factory NinjaTypography.scaled(double headingScale) {
    TextStyle s(double size, double height) => TextStyle(fontSize: size, height: height);
    return NinjaTypography(
      title: s(25.6 * headingScale, 1.15),
      headline: s(18.4 * headingScale, 1.2),
      name: s(16, 1.25),
      body: s(15, 1.4),
      note: s(14, 1.4),
      caption: s(13, 1.35),
      micro: s(11, 1.3),
      display: s(30, 1.1),
      displayLg: s(40, 1.05),
    );
  }

  static const tabular = [FontFeature.tabularFigures()];
}

/// Corners, shadows and measures (theme.css, index.css, chrome.ts)
abstract final class Ninja {
  /// Big cards, the dock, the tray, sheets
  static const cardRadius = 28.0;
  static const sheetRadius = 28.0;

  /// Panels, notices
  static const panelRadius = 24.0;

  /// Tiles, option pills, suggestion cards
  static const tileRadius = 20.0;

  /// The page's side padding and the gap between sections
  static const pagePadding = 16.0;
  static const sectionGap = 20.0;

  /// The app is a column this wide at most, centred on a wide screen
  static const maxWidth = 512.0;

  /// A card or panel lifted off the page (--surface-shadow); on dark a hairline instead
  static const surfaceShadow = [
    BoxShadow(color: Color(0x0A000000), offset: Offset(0, 1), blurRadius: 2),
    BoxShadow(color: Color(0x29000000), offset: Offset(0, 8), blurRadius: 24, spreadRadius: -8),
  ];

  /// The dock (--slab-shadow)
  static const slabShadow = [BoxShadow(color: Color(0x47000000), offset: Offset(0, 6), blurRadius: 18, spreadRadius: -10)];

  /// The primary call to action
  static const ctaShadow = [BoxShadow(color: Color(0x73000000), offset: Offset(0, 8), blurRadius: 20, spreadRadius: -10)];

  /// A sheet over the page
  static const sheetShadow = [BoxShadow(color: Color(0x8C000000), offset: Offset(0, 24), blurRadius: 60, spreadRadius: -16)];

  /// The scrim behind a sheet, and behind the open tray
  static const sheetScrim = Color(0x73000000);
  static const trayScrim = Color(0x66000000);
}

/// The customer app's theme: colours, type, the brand's corner radius. It
/// rides on Material's ThemeData as an extension, one per brightness, and is
/// read with `context.theme`.
class NinjaTheme extends ThemeExtension<NinjaTheme> {
  final NinjaColors colors;
  final NinjaTypography typography;

  /// The brand's radius seed (the style's xl by default): the web's --radius
  final double radius;

  const NinjaTheme({required this.colors, required this.typography, this.radius = 24});

  factory NinjaTheme.neutral(Brightness brightness) {
    final colors = NinjaColors.of(brightness);
    return NinjaTheme(colors: colors, typography: NinjaTypography.scaled(1.1));
  }

  // The web's radius scale, from the seed
  double get radiusSm => (radius - 4).clamp(0, double.infinity);
  double get radiusMd => (radius - 2).clamp(0, double.infinity);
  double get radiusLg => radius;
  double get radiusXl => radius + 4;
  double get radius2xl => radius + 8;
  double get radius3xl => radius + 16;

  /// A card or panel lifted off the page: a shadow on light, a hairline on dark
  BoxDecoration surface({double? radius, Color? color}) {
    final corners = BorderRadius.circular(radius ?? radiusLg);
    if (colors.brightness == Brightness.dark) {
      return BoxDecoration(color: color ?? colors.card, borderRadius: corners, border: Border.all(color: colors.border));
    }
    return BoxDecoration(color: color ?? colors.card, borderRadius: corners, boxShadow: Ninja.surfaceShadow);
  }

  @override
  NinjaTheme copyWith({NinjaColors? colors, NinjaTypography? typography, double? radius}) => NinjaTheme(
        colors: colors ?? this.colors,
        typography: typography ?? this.typography,
        radius: radius ?? this.radius,
      );

  @override
  NinjaTheme lerp(NinjaTheme? other, double t) {
    if (other == null) return this;
    return NinjaTheme(
      colors: NinjaColors.lerp(colors, other.colors, t),
      typography: t < 0.5 ? typography : other.typography,
      radius: radius + (other.radius - radius) * t,
    );
  }
}

extension NinjaThemeContext on BuildContext {
  /// The customer app's theme for this part of the tree
  NinjaTheme get theme => Theme.of(this).extension<NinjaTheme>() ?? NinjaTheme.neutral(Theme.of(this).brightness);
}

/// Material's theme around a [NinjaTheme], for the Material widgets still in
/// use (text fields, sliders, progress, the scaffold): the same roles, set in
/// [fontFamily], with [extensions] riding along
ThemeData materialThemeFor(NinjaTheme theme, {String? fontFamily, List<ThemeExtension<dynamic>> extensions = const []}) {
  final c = theme.colors;
  return ThemeData(
    brightness: c.brightness,
    useMaterial3: true,
    fontFamily: fontFamily,
    colorScheme: ColorScheme(
      brightness: c.brightness,
      primary: c.primary,
      onPrimary: c.primaryForeground,
      secondary: c.secondary,
      onSecondary: c.secondaryForeground,
      error: c.destructive,
      onError: c.destructiveForeground,
      surface: c.background,
      onSurface: c.foreground,
      surfaceContainerHighest: c.muted,
      onSurfaceVariant: c.mutedForeground,
      outline: c.border,
      outlineVariant: c.border,
    ),
    scaffoldBackgroundColor: c.background,
    canvasColor: c.background,
    dividerColor: c.border,
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    textSelectionTheme: TextSelectionThemeData(cursorColor: c.foreground, selectionHandleColor: c.primary),
    progressIndicatorTheme: ProgressIndicatorThemeData(color: c.foreground),
    extensions: [theme, ...extensions],
  );
}

/// Both schemes' Material themes, for the parts of the page that are always
/// dark (a sheet, the dock) wherever the page is light
class NinjaSchemes extends InheritedWidget {
  final ThemeData light;
  final ThemeData dark;

  const NinjaSchemes({super.key, required this.light, required this.dark, required super.child});

  /// The dark scheme: the app's own, or the neutral one outside the app (a test)
  static ThemeData darkOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<NinjaSchemes>()?.dark ?? materialThemeFor(NinjaTheme.neutral(Brightness.dark));

  @override
  bool updateShouldNotify(NinjaSchemes oldWidget) => oldWidget.light != light || oldWidget.dark != dark;
}

/// [child] set in the dark scheme on the dock's own slab, as the web's
/// sheet is (components/ui/ninja-sheet.tsx): its page is the slab and its
/// action the dock's, the other roles mixed from the slab's two inks, so a
/// sheet is the dock's material in the business's colour on either page,
/// not the dark page's
class DarkScope extends StatelessWidget {
  final Widget child;

  const DarkScope({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final dock = context.theme.colors;
    final dark = NinjaSchemes.darkOf(context);
    final ninja = dark.extension<NinjaTheme>() ?? NinjaTheme.neutral(Brightness.dark);
    final slab = dock.slab;
    final ink = dock.slabInk;
    Color mix(double t) => Color.lerp(slab, ink, t)!;
    final colors = ninja.colors.copyWith(
      background: slab,
      foreground: ink,
      card: mix(0.06),
      popover: mix(0.08),
      muted: mix(0.10),
      accent: mix(0.10),
      accentForeground: ink,
      mutedForeground: mix(0.62),
      border: mix(0.14),
      input: mix(0.18),
      primary: dock.primary,
      primaryForeground: dock.primaryForeground,
      slab: slab,
      slabInk: ink,
    );
    final theme = dark.copyWith(
      colorScheme: dark.colorScheme.copyWith(
        surface: slab,
        onSurface: ink,
        primary: dock.primary,
        onPrimary: dock.primaryForeground,
        outline: colors.border,
      ),
      extensions: [
        for (final extension in dark.extensions.values) extension is NinjaTheme ? ninja.copyWith(colors: colors) : extension,
      ],
    );
    return Theme(
      data: theme,
      child: DefaultTextStyle.merge(style: TextStyle(color: ink), child: IconTheme.merge(data: IconThemeData(color: ink), child: child)),
    );
  }
}
