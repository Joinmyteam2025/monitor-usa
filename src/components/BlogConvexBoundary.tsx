import {
  Component,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";

type BlogConvexContextValue = {
  convexFailed: boolean;
  markConvexFailed: () => void;
};

const BlogConvexContext = createContext<BlogConvexContextValue>({
  convexFailed: false,
  markConvexFailed: () => {},
});

export function useBlogConvexStatus() {
  return useContext(BlogConvexContext);
}

class BlogConvexErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  constructor(props: { children: ReactNode; onError: () => void }) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function BlogConvexBoundary({ children }: { children: ReactNode }) {
  const [convexFailed, setConvexFailed] = useState(false);
  const value = useMemo(
    () => ({
      convexFailed,
      markConvexFailed: () => setConvexFailed(true),
    }),
    [convexFailed],
  );

  return (
    <BlogConvexContext.Provider value={value}>
      {convexFailed ? (
        children
      ) : (
        <BlogConvexErrorBoundary onError={() => setConvexFailed(true)}>
          {children}
        </BlogConvexErrorBoundary>
      )}
    </BlogConvexContext.Provider>
  );
}
