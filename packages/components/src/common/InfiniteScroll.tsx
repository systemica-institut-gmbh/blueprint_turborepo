"use client";

import { useEffect, useRef } from "react";

export interface InfiniteScrollProps extends React.HTMLAttributes<HTMLDivElement> {
  isFetching: boolean;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  limit: number;
  isLastPage: boolean;
  children?: React.ReactNode;
}

export function InfiniteScroll({
  isFetching,
  page,
  setPage,
  limit,
  isLastPage,
  children,
  ...props
}: InfiniteScrollProps) {
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLastPage && !isFetching) {
          setPage((prevPage) => prevPage + 1);
        }
      },
      { rootMargin: "100px" }
    );
    if (nodeRef.current) observer.observe(nodeRef.current);

    return () => observer.disconnect();
  }, [page, limit, isFetching, isLastPage, setPage]);

  return (
    <>
      <div {...props}>{children}</div>
      <div ref={nodeRef}></div>
    </>
  );
}
