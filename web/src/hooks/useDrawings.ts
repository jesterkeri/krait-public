
import { useState, useCallback, useEffect, useRef } from "react";
import type { Drawing, DrawingTool } from "@/types/drawing";
import { DEFAULT_DRAWING_COLOR } from "@/types/drawing";

const STORAGE_PREFIX = "krait-drawings-";

function generateId(): string {
  return `d_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function useDrawings(instrument: string, timeframe: string) {
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [activeTool, setActiveTool] = useState<DrawingTool>("cursor");
  const [activeColor, setActiveColor] = useState(DEFAULT_DRAWING_COLOR);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<Drawing[][]>([]);
  const [redoStack, setRedoStack] = useState<Drawing[][]>([]);
  const loadedRef = useRef(false);

  const storageKey = `${STORAGE_PREFIX}${instrument}-${timeframe}`;

  // Load from localStorage
  useEffect(() => {
    loadedRef.current = false;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setDrawings(JSON.parse(saved));
      } else {
        setDrawings([]);
      }
    } catch {
      setDrawings([]);
    }
    // Mark as loaded after state update flushes
    requestAnimationFrame(() => { loadedRef.current = true; });
    setSelectedId(null);
    setUndoStack([]);
    setRedoStack([]);
  }, [storageKey]);

  // Save to localStorage — skip until initial load completes
  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(drawings));
    } catch {
      // storage full or unavailable
    }
  }, [drawings, storageKey]);

  const pushUndo = useCallback((prev: Drawing[]) => {
    setUndoStack((stack) => [...stack.slice(-50), prev]);
    setRedoStack([]);
  }, []);

  const addDrawing = useCallback((drawing: Omit<Drawing, "id">) => {
    pushUndo(drawings);
    const newDrawing: Drawing = { ...drawing, id: generateId() };
    setDrawings((prev) => [...prev, newDrawing]);
    setActiveTool("cursor");
    return newDrawing.id;
  }, [drawings, pushUndo]);

  const updateDrawing = useCallback((id: string, updates: Partial<Drawing>) => {
    pushUndo(drawings);
    setDrawings((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    );
  }, [drawings, pushUndo]);

  const removeDrawing = useCallback((id: string) => {
    pushUndo(drawings);
    setDrawings((prev) => prev.filter((d) => d.id !== id));
    if (selectedId === id) setSelectedId(null);
  }, [drawings, selectedId, pushUndo]);

  const clearAll = useCallback(() => {
    pushUndo(drawings);
    setDrawings([]);
    setSelectedId(null);
  }, [drawings, pushUndo]);

  const undo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1]!;
    setRedoStack((stack) => [...stack, drawings]);
    setUndoStack((stack) => stack.slice(0, -1));
    setDrawings(prev);
  }, [undoStack, drawings]);

  const redo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1]!;
    setUndoStack((stack) => [...stack, drawings]);
    setRedoStack((stack) => stack.slice(0, -1));
    setDrawings(next);
  }, [redoStack, drawings]);

  return {
    drawings,
    activeTool,
    activeColor,
    selectedId,
    setActiveTool,
    setActiveColor,
    setSelectedId,
    addDrawing,
    updateDrawing,
    removeDrawing,
    clearAll,
    undo,
    redo,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
  };
}
