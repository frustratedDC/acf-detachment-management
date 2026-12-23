import React, { useState } from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Shirt, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import UniformRequestForm from '@/components/forms/UniformRequestForm';
import UniformPosterDialog from '@/components/uniform/UniformPosterDialog';

export default function UniformExchange() {
  const [open, setOpen] = useState(true);
  const [posterOpen, setPosterOpen] = useState(false);

  return (
    <div className="p-6 space-y-6">
      <PageHeader 
        title="Uniform Exchange" 
        description="Request uniform items and exchanges"
        icon={Shirt}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setPosterOpen(true)}>
              <QrCode className="w-4 h-4 mr-1.5" />
              Public Link & Poster
            </Button>
            <Button onClick={() => setOpen(true)}>Open Form</Button>
          </div>
        }
      />
      <UniformRequestForm open={open} onClose={() => setOpen(false)} />
      <UniformPosterDialog open={posterOpen} onClose={() => setPosterOpen(false)} />
    </div>
  );
}