import React, { useState } from 'react';

function getInitials(name) {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) return '?';

  return parts.map((part) => part.charAt(0).toUpperCase()).join('');
}

export default function UserAvatar({
  src,
  name,
  alt = '',
  className = '',
  fallbackClassName = '',
  ...imageProps
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showPicture = Boolean(src) && failedSrc !== src;

  if (showPicture) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        {...imageProps}
      />
    );
  }

  return (
    <span className={`${className} ${fallbackClassName}`.trim()} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
