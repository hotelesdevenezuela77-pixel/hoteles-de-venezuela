import {
  AlertTriangle,
  Anchor,
  BedDouble,
  Camera,
  Compass,
  Fuel,
  Leaf,
  MapPin,
  Palette,
  Route as RouteIcon,
  Signal,
  Sparkles,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { QuickPinCategory } from "@/types/expeditionGuide";

export function getQuickPinCategoryIcon(category: QuickPinCategory | string): LucideIcon {
  switch (category) {
    case "comida":
      return Utensils;
    case "gasolina":
      return Fuel;
    case "actividad_costo":
      return Sparkles;
    case "sitio_turistico":
      return Compass;
    case "via_tierra":
      return RouteIcon;
    case "marina_muelle":
      return Anchor;
    case "alojamiento_aliado":
      return BedDouble;
    case "mirador_fotografia":
      return Camera;
    case "alerta_precaucion":
      return AlertTriangle;
    case "fauna_naturaleza":
      return Leaf;
    case "senal_servicios":
      return Signal;
    case "cultura_artesania":
      return Palette;
    default:
      return MapPin;
  }
}
