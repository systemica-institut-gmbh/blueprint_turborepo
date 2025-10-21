import React from "react";

export default function NoData() {
  return (
    <div className="flex flex-col gap-y-2 justify-center items-center h-32 mt-4 text-muted-foreground">
      <h4 className="text-3xl text-center">¯\_(ツ)_/¯</h4>
      <p className="text-sm">No data found</p>
    </div>
  );
}
