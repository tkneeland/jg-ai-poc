"use client";
// "Open on your phone": a QR code of this computer's Wi-Fi address (A35).
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function PhoneDialog({ url, open, onOpenChange }: { url: string | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Open on your phone</DialogTitle>
          <DialogDescription>Put your phone on the same Wi-Fi as this computer, then scan with the camera.</DialogDescription>
        </DialogHeader>
        {url ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="rounded-xl border bg-white p-3">
              <QRCodeSVG value={url} size={184} marginSize={0} />
            </div>
            <p className="font-mono text-sm select-all">{url}</p>
            <p className="text-center text-xs text-muted-foreground">
              Won&apos;t load? If this Mac asked whether Node can accept incoming connections, choose Allow.
            </p>
          </div>
        ) : (
          <p className="py-4 text-sm text-muted-foreground">This computer isn&apos;t on a Wi-Fi network right now.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
