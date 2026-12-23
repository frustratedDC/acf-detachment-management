import React from 'react';
import { Shirt } from 'lucide-react';
import PublicUniformRequestForm from '@/components/forms/PublicUniformRequestForm';

export default function PublicUniformRequest() {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground py-5 px-4">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Shirt className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] opacity-70">Army Cadet Force</p>
            <h1 className="text-lg font-bold leading-tight">Uniform Request</h1>
          </div>
        </div>
      </header>
      <main className="max-w-xl mx-auto p-4 pb-16">
        <PublicUniformRequestForm />
      </main>
    </div>
  );
}