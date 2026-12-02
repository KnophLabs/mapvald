import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "./ui/drawer";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useIsMobile } from "@/hooks/use-mobile";

/* Reusable, app-wide, promise-based confirmation prompt.
 * - Desktop: shadcn Dialog (modal popup)
 * - Mobile : shadcn Drawer (bottom sheet)
 *
 * Usage:
 *   const confirm = useConfirm();
 *   const ok = await confirm({ title, description, confirmLabel });
 *   if (!ok) return;
 *
 * For irreversible actions, pass `confirmationKeyword` to require the user to
 * type a confirmation phrase (surrounding whitespace ignored) before the
 * confirm button enables:
 *   const ok = await confirm({ title, destructive: true,
 *     confirmationKeyword: "DELETE", confirmationPrompt: "Type DELETE to confirm." });
 */

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /* When set, the confirm button stays disabled until the user types this text
   * (ignoring surrounding whitespace) — a deliberate friction gate for
   * high-stakes, irreversible actions. */
  confirmationKeyword?: string;
  /* Label shown above the confirmation input. Falls back to a generic prompt. */
  confirmationPrompt?: string;
}

interface InternalState extends ConfirmOptions {
  open: boolean;
}

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export const ConfirmProvider = ({ children }: { children: ReactNode }): ReactElement => {
  const [state, setState] = useState<InternalState>({ open: false, title: "" });
  const [typed, setTyped] = useState<string>("");
  const resolverRef = useRef<((v: boolean) => void) | null>(null);
  const isMobile = useIsMobile();

  const confirm = useCallback<ConfirmFn>((opts) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setTyped("");
      setState({ ...opts, open: true });
    });
  }, []);

  const settle = useCallback((value: boolean): void => {
    const r = resolverRef.current;
    resolverRef.current = null;
    setState((s) => ({ ...s, open: false }));
    setTyped("");
    if (r) r(value);
  }, []);

  const titleText = state.title;
  const descText = state.description;
  const confirmText = state.confirmLabel ?? "OK";
  const cancelText = state.cancelLabel ?? "Cancel";
  const destructive = state.destructive === true;
  const keyword = state.confirmationKeyword;
  /* Gate the confirm action when a keyword is required. */
  const confirmDisabled = Boolean(keyword) && typed.trim() !== keyword;

  const value = useMemo<ConfirmFn>(() => confirm, [confirm]);

  /* The type-to-confirm field, rendered inside whichever surface is active. */
  const keywordField = keyword ? (
    <div className="space-y-2">
      <label htmlFor="confirm-keyword" className="text-sm text-muted-foreground">
        {state.confirmationPrompt ?? `Type ${keyword} to confirm.`}
      </label>
      <Input
        id="confirm-keyword"
        autoComplete="off"
        value={typed}
        onChange={(e): void => setTyped(e.target.value)}
        placeholder={keyword}
        data-testid="confirm-keyword-input"
      />
    </div>
  ) : null;

  const confirmButton = (
    <Button
      variant={destructive ? "destructive" : "default"}
      disabled={confirmDisabled}
      onClick={(): void => settle(true)}
      data-testid="confirm-accept"
    >
      {confirmText}
    </Button>
  );

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {isMobile ? (
        <Drawer
          open={state.open}
          onOpenChange={(o): void => {
            if (!o) settle(false);
          }}
        >
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle className="font-display">{titleText}</DrawerTitle>
              {descText && <DrawerDescription>{descText}</DrawerDescription>}
            </DrawerHeader>
            {keywordField && <div className="px-4">{keywordField}</div>}
            <DrawerFooter className="flex-col gap-2 pt-2">
              {confirmButton}
              <Button variant="outline" onClick={(): void => settle(false)}>
                {cancelText}
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog
          open={state.open}
          onOpenChange={(o): void => {
            if (!o) settle(false);
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">{titleText}</DialogTitle>
              {descText && <DialogDescription>{descText}</DialogDescription>}
            </DialogHeader>
            {keywordField}
            <DialogFooter className="gap-2 sm:gap-2">
              <Button variant="outline" onClick={(): void => settle(false)}>
                {cancelText}
              </Button>
              {confirmButton}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </ConfirmContext.Provider>
  );
};

export const useConfirm = (): ConfirmFn => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within <ConfirmProvider>");
  }
  return ctx;
};
