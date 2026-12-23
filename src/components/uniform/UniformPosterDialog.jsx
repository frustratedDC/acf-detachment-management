import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QrCode, Copy, Printer } from 'lucide-react';
import { toast } from 'sonner';

export default function UniformPosterDialog({ open, onClose }) {
  const [copied, setCopied] = useState(false);
  const publicUrl = `${window.location.origin}/uniform-request`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=560x560&margin=0&data=${encodeURIComponent(publicUrl)}`;

  useEffect(() => () => document.body.classList.remove('printing-poster'), []);

  async function copyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Public link copied');
    setTimeout(() => setCopied(false), 2000);
  }

  function printPoster() {
    document.body.classList.add('printing-poster');
    const cleanup = () => {
      document.body.classList.remove('printing-poster');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5" />
              Public Link & Poster
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium">Public link</p>
              <div className="flex gap-2 mt-1.5">
                <Input readOnly value={publicUrl} className="font-mono text-xs" onFocus={(e) => e.target.select()} />
                <Button variant="outline" size="icon" onClick={copyLink} title="Copy link">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                {copied ? 'Copied.' : 'Share this with cadets and parents — it opens the uniform request form.'}
              </p>
            </div>

            <div className="flex items-center gap-4 p-3 rounded-lg border bg-muted/30">
              <img src={qrUrl} alt="QR code for the uniform request form" className="w-24 h-24 rounded bg-white p-1 border" />
              <div className="text-xs text-muted-foreground">
                <p className="font-medium text-foreground text-sm mb-1">QR code</p>
                Scan with a phone camera to open the form instantly.
              </div>
            </div>

            <Button onClick={printPoster} className="w-full">
              <Printer className="w-4 h-4 mr-1.5" />
              Print poster (A4)
            </Button>
            <p className="text-[11px] text-muted-foreground text-center">
              The printed poster carries the QR code and link. If the link opens a login page, ask the app owner to switch app visibility to public in Settings.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {createPortal(
        <div className="poster-print-area">
          <div className="poster-sheet bg-white flex flex-col">
            <div className="bg-primary text-primary-foreground rounded-2xl px-10 py-8">
              <p className="text-[11px] uppercase tracking-[0.3em] opacity-70">Army Cadet Force</p>
              <h1 className="text-4xl font-bold mt-1 leading-tight">Uniform Requests</h1>
              <p className="text-sm opacity-80 mt-2">Initial issue and exchanges — submit online</p>
            </div>

            <div className="mt-10 flex-1 flex flex-col items-center text-center">
              <p className="text-xl font-semibold">Scan the code with your phone camera</p>
              <p className="text-sm text-muted-foreground mt-1">or type the link below into any browser</p>

              <div className="mt-8 p-4 bg-white border-2 border-foreground/10 rounded-2xl">
                <img src={qrUrl} alt="QR code for the uniform request form" className="w-[72mm] h-[72mm]" />
              </div>

              <p className="mt-6 text-xs font-mono break-all text-muted-foreground">{publicUrl}</p>

              <div className="mt-10 w-full border-t pt-6 grid grid-cols-3 gap-4 text-left">
                <div>
                  <p className="text-2xl font-bold text-primary">1</p>
                  <p className="text-sm font-medium mt-1">Enter your details</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Personnel number and surname.</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">2</p>
                  <p className="text-sm font-medium mt-1">Add measurements</p>
                  <p className="text-xs text-muted-foreground mt-0.5">For a first uniform, or the size you need.</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">3</p>
                  <p className="text-sm font-medium mt-1">Send to the DC</p>
                  <p className="text-xs text-muted-foreground mt-0.5">The request lands with detachment staff.</p>
                </div>
              </div>
            </div>

            <p className="mt-8 text-[11px] text-center text-muted-foreground">
              No app login needed · Takes about 2 minutes
            </p>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}