import { Suspense, lazy } from 'react';
import { EDITOR, useEditor } from '../lib/editor.js';

// The editor lives in its own file, fetched only once it's on. Its switch is in the preview only.
const part = (name) => lazy(() => import('./Editor.jsx').then((m) => ({ default: m[name] })));
const Switch = EDITOR ? part('EditorSwitch') : null;
const Marks = part('EditorMarks');
const Tray = part('EditorTray');
const whenOn = (component) => function WhenOn(props) {
  const C = component;
  return useEditor().on ? <Suspense fallback={null}><C {...props} /></Suspense> : null;
};
export const EditorSwitch = () => (Switch ? <Suspense fallback={null}><Switch /></Suspense> : null);
export const EditorMarks = whenOn(Marks);
export const EditorTray = whenOn(Tray);
