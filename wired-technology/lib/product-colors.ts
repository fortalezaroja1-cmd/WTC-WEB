const COLORS: Record<string, string> = {
  blanco: "#ffffff", rojo: "#dc2626", negro: "#111827", verde: "#16a34a",
  azul: "#2563eb", amarillo: "#facc15", gris: "#9ca3af", naranja: "#f97316",
  cafe: "#78350f", marron: "#78350f",
};

export function productColor(name: string) {
  const color = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^color\s+/, "").trim();
  return COLORS[color] ? { name: color, value: COLORS[color] } : null;
}
