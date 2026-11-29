import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Editor, type ImageBatchUploadHandler } from "../src/components/ui/editor";

function Fixture() {
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(0);
  const [calls, setCalls] = useState<string[]>([]);
  const single = location.search === "?single";
  const batch: ImageBatchUploadHandler = async (files, { source, settle }) => {
    setCalls(previous => [...previous, source + " " + files.map(file => file.name).join(" ")]);
    settle(2, { src: "/two.png", previewSrc: null });
    settle(0, { src: "/zero.png", previewSrc: null });
    settle(1, null);
    settle(3, new Error("Storage unavailable"));
    // Returning without settling file 4 simulates Stop.
  };
  return <>
    <Editor value={value} onChange={setValue} enableImages enableImagePasteDrop
      onRequestImage={() => ({ kind: "file", file: new File(["image"], "picked.png", { type: "image/png" }), alt: "Chosen alt" })}
      onPendingUploadsChange={setPending}
      {...(single ? {
        onUploadImage: async (file: File) => {
          setCalls(previous => [...previous, file.name]);
          return { src: "/" + file.name, previewSrc: null };
        },
      } : { onUploadImages: batch })} />
    <output aria-label="Calls">{calls.join("; ")}</output>
    <output aria-label="Pending">{pending}</output>
    <output aria-label="Stored">{value}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
