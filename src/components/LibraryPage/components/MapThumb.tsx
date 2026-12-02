import { useEffect, useState, type ReactElement } from "react";

import type { StoredMap } from "@/types/GeoPdf.types";

/* A stored map's thumbnail, 4:3 and cropped to fill.
 *
 * The blob gets an object URL that is revoked when the thumbnail changes or the
 * card unmounts — a grid of these leaks a decoded image each otherwise. The
 * placeholder is the same aspect ratio as the image so the grid does not reflow
 * when it resolves. */
export const MapThumb = ({ map }: { map: StoredMap }): ReactElement => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(map.thumbnail);
    setUrl(objectUrl);
    return (): void => URL.revokeObjectURL(objectUrl);
  }, [map.thumbnail]);

  if (url === null) return <div className="aspect-[4/3] w-full rounded-lg bg-secondary" />;

  return (
    <img
      src={url}
      alt={map.name}
      loading="lazy"
      className="aspect-[4/3] w-full rounded-lg object-cover"
    />
  );
};
