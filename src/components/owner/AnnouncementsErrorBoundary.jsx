import { Component } from "react";

export default class AnnouncementsErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
  }

  static getDerivedStateFromError(
    error
  ) {
    return {
      hasError: true,
      errorMessage:
        error?.message ||
        "Something went wrong loading announcements.",
    };
  }

  componentDidCatch(error, info) {
    console.error(
      "[Announcements] render error",
      error,
      info
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="sd-stadium-panel sd-stack sd-stack--lg">
          <h2 className="sd-heading sd-heading--lg">
            📢 Announcements
          </h2>
          <div className="sd-alert sd-alert--warning">
            <strong>
              Unable to load announcements.
            </strong>
            <p className="sd-text sd-text--sm">
              {this.state.errorMessage}
            </p>
          </div>
          <button
            type="button"
            className="sd-btn sd-btn--secondary"
            onClick={() =>
              this.setState({
                hasError: false,
                errorMessage: "",
              })
            }
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
