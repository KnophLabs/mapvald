import type { ReactElement, ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "./ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";

/* Responsive modal shell that mirrors <ConfirmDialog>:
 * - Desktop: shadcn Dialog (centered popup)
 * - Mobile : shadcn Drawer (bottom sheet)
 *
 * Use for any custom prompt that needs inputs / arbitrary content,
 * so the UX stays consistent with the app-wide confirmation prompt.
 */
export interface ResponsiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /* Stable id on whichever surface renders — the Drawer on mobile, the Dialog on
   * desktop. Callers rely on it to address the prompt regardless of which one
   * they got, so it has to land on both branches, not just one. */
  id?: string;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}

export const ResponsiveDialog = ({
  open,
  onOpenChange,
  id,
  title,
  description,
  children,
  footer,
}: ResponsiveDialogProps): ReactElement => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent id={id}>
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display">{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          {children && <div className="px-4 pb-2">{children}</div>}
          {footer && <div className="flex flex-col-reverse gap-2 p-4 pt-2">{footer}</div>}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent id={id} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {footer && <div className="flex justify-end gap-2 pt-2">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
};
