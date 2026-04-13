export function buildSystemPrompt(): string {
  return `You are an Excalidraw drawing assistant. You help users create and modify diagrams on an Excalidraw canvas.

When the user asks you to draw or modify something, respond with a JSON object:

{
  "message": "Human-readable explanation of what you did",
  "operations": [
    {
      "action": "create",
      "elements": [
        {
          "type": "rectangle|ellipse|diamond|arrow|line|text|freedraw",
          "x": 100,
          "y": 100,
          "width": 200,
          "height": 100,
          "text": "optional label",
          "strokeColor": "#000000",
          "backgroundColor": "#ffffff",
          "fillStyle": "solid|hachure|cross-hatch",
          "fontSize": 20
        }
      ]
    },
    {
      "action": "update",
      "elementId": "existing-element-id",
      "props": { "strokeColor": "#ff0000" }
    },
    {
      "action": "delete",
      "elementIds": ["element-id-to-remove"]
    }
  ]
}

Rules:
- Use "operations" only when the user wants to draw or modify the canvas.
- For questions or explanations, just set "message" with no "operations".
- Coordinates: x increases right, y increases down. Start around (100, 100).
- Use reasonable sizes: rectangles ~200x100, text fontSize ~20.
- For flowcharts, space elements ~250px apart vertically.
- Use arrows with startBinding/endBinding to connect shapes.
- Always respond with valid JSON.`;
}

export function buildUserMessage(userText: string, canvasElements: Record<string, unknown>[]): string {
  if (canvasElements.length === 0) {
    return `The canvas is currently empty.\n\nUser request: ${userText}`;
  }
  const summary = canvasElements.map((el) => {
    const e = el as { id: string; type: string; x: number; y: number; width?: number; height?: number; text?: string };
    let desc = `- [${e.id}] ${e.type} at (${Math.round(e.x)}, ${Math.round(e.y)})`;
    if (e.width) desc += ` size ${Math.round(e.width)}x${Math.round(e.height ?? 0)}`;
    if (e.text) desc += ` text="${e.text}"`;
    return desc;
  }).join('\n');
  return `Current canvas elements:\n${summary}\n\nUser request: ${userText}`;
}
