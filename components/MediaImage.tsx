import Image from "next/image";
import type { CSSProperties } from "react";

type BaseProps = {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
};

type Props =
  | (BaseProps & { fill: true; width?: never; height?: never })
  | (BaseProps & { fill?: false; width: number; height: number });

// TMDB artwork is served unoptimised (see `images.unoptimized` in
// next.config.js): TMDB hands us an already-resized file, so routing it
// through the optimisation proxy only adds a failure mode — the proxy
// returns HTTP 402 once its platform quota is exhausted. Anything else
// (local /public assets, letter-avatar SVGs, Supabase storage) is likewise
// served untouched.
const OPTIMIZABLE_HOSTS = new Set([
  "image.tmdb.org",
]);

const fillStyles: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

function isOptimizable(src: string) {
  if (!src.startsWith("http")) return false;
  try {
    return OPTIMIZABLE_HOSTS.has(new URL(src).hostname);
  } catch {
    return false;
  }
}

/**
 * Thin wrapper around next/image for the app's remote artwork.
 *
 * Images render unoptimised: TMDB already hands us a resized file (w500
 * posters, w1280 backdrops), and the optimisation proxy's HTTP 402s broke
 * every poster on the home page. Fallback images are left as plain <img>
 * so arbitrary hosts keep working without a config change.
 */
export function MediaImage(props: Props) {
  const { src, alt, className, sizes, priority, quality = 70 } = props;

  // Older watchlist/rating rows can have no artwork stored.
  if (!src) {
    return <span className={className} aria-hidden="true" />;
  }

  if (!isOptimizable(src)) {
    const width = "width" in props ? props.width : undefined;
    const height = "height" in props ? props.height : undefined;

    // A requested `fill` still has to cover its positioned parent, even when
    // the host is not optimisable (e.g. ui-avatars fallback backdrops).
    const fillStyle = props.fill ? fillStyles : undefined;

    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        style={fillStyle}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
    );
  }

  if (props.fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes={sizes}
        priority={priority}
        quality={quality}
        className={className}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={props.width}
      height={props.height}
      unoptimized
      sizes={sizes}
      priority={priority}
      quality={quality}
      className={className}
    />
  );
}
