import React from "react";
import { Composition, registerRoot } from "remotion";
import { NarratedFilm } from "./papercraft/NarratedFilm";
import type { Narration } from "./papercraft/types";
import manifest from "./lc-narration.json";

const narration: Narration = manifest;
const Film: React.FC = () => <NarratedFilm narration={narration}/>;
const Root: React.FC = () => <Composition id="LamChoiFilm" component={Film}
  width={1080} height={1920} fps={30} durationInFrames={Math.ceil(narration.duration*30)}/>;
registerRoot(Root);
