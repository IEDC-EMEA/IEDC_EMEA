import { Check, ChevronDown } from "lucide-react";
import * as SelectPrimitive from "@radix-ui/react-select";

/**
 * Accessible styled select (Radix, same primitive as shadcn's Select) that matches
 * the site's underline fields. Controlled: pass value + onValueChange.
 */
export default function FormSelect({ id, value, onValueChange, options, placeholder = "Select", invalid, describedBy, onBlur }) {
  return (
    <SelectPrimitive.Root value={value || undefined} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        id={id}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="field flex items-center justify-between text-left data-[placeholder]:text-ink-mute/70"
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className="h-4 w-4 text-ink-mute" aria-hidden />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-72 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-ink/10 bg-paper text-ink shadow-[0_18px_40px_-12px_rgba(22,20,15,0.35)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2"
        >
          <SelectPrimitive.Viewport className="max-h-72 p-1.5">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o}
                value={o}
                className="relative flex cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-3 text-[15px] outline-none data-[highlighted]:bg-moss-tint data-[state=checked]:font-medium"
              >
                <SelectPrimitive.ItemIndicator className="absolute left-2.5">
                  <Check className="h-4 w-4 text-moss" aria-hidden />
                </SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{o}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
