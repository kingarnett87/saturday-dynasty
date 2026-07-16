import { Link } from "react-router-dom";

import logoSrc from "../../assets/logo.png";

const SIZE_CLASS = {
  nav: "sd-logo--nav",
  small: "sd-logo--nav",
  page: "sd-logo--page",
  medium: "sd-logo--page",
  auth: "sd-logo--auth",
  large: "sd-logo--auth",
  hero: "sd-logo--hero",
  flagship: "sd-logo--flagship",
  brand: "sd-logo--brand",
  loading: "sd-logo--loading-size",
  inline: "sd-logo--inline",
};

export default function Logo({
  size = "page",
  to,
  glow = false,
  loading = false,
  float = false,
  showTagline = false,
  showName = false,
  className = "",
  alt = "Saturday Dynasty",
}) {
  const image = (
    <img
      src={logoSrc}
      alt={alt}
      className={[
        "sd-logo__image",
        SIZE_CLASS[size] || SIZE_CLASS.page,
        glow ? "sd-logo__image--glow" : "",
        loading ? "sd-logo__image--loading" : "",
        float ? "sd-logo__image--float" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      draggable={false}
    />
  );

  const content = (
    <div
      className={[
        "sd-logo",
        SIZE_CLASS[size] || "sd-logo--page",
        glow ? "sd-logo--glow" : "",
        loading ? "sd-logo--loading" : "",
        float ? "sd-logo--float" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {image}
      {(showName || showTagline) && (
        <div className="sd-logo__text">
          {showName && (
            <span className="sd-logo__name">
              SATURDAY DYNASTY
            </span>
          )}
          {showTagline && (
            <span className="sd-logo__tagline">
              Think You Know College Football? Prove It.
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="sd-logo__link"
        aria-label="Saturday Dynasty home"
      >
        {content}
      </Link>
    );
  }

  return content;
}
