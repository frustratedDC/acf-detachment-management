import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Send, ArrowRight } from 'lucide-react';
import { SIZING_FIELDS } from '@/lib/uniformSizing';
import { usePersonnel } from '@/lib/usePersonnel';

export default function PublicUniformRequestForm() {
  const { personnel, loading } = usePersonnel();
  const [step, setStep] = useState('identity'); // identity | indent | exchange | done
  const [pNumber, setPNumber] = useState('');
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');

  const [sizing, setSizing] = useState({});
  const [isBootOrder, setIsBootOrder] = useState(false);

  const [itemName, setItemName] = useState('');
  const [sizeReturning, setSizeReturning] = useState('');
  const [newSizeRequired, setNewSizeRequired] = useState('');
  const [reasonForReturn, setReasonForReturn] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Signed-in cadets are identified by their own personnel record
  const linked = !!personnel?.PNumber;
  const identity = linked
    ? { PNumber: personnel.PNumber, FirstName: personnel.FirstName || '', Surname: personnel.Surname || '' }
    : { PNumber: pNumber, FirstName: firstName, Surname: surname };
  const displayName = linked
    ? [personnel.Rank, personnel.FirstName, personnel.Surname].filter(Boolean).join(' ')
    : '';

  function chooseStep(next) {
    setError('');
    if (!identity.PNumber.trim() || !identity.Surname.trim()) {
      setError('Enter your personnel number and surname first');
      return;
    }
    setStep(next);
  }

  async function submit(requestType) {
    setError('');
    if (requestType === 'Initial Indent') {
      for (const f of SIZING_FIELDS) {
        if (!sizing[f.key]) {
          setError(`${f.label} is required`);
          return;
        }
      }
    } else if (!itemName || !sizeReturning || !newSizeRequired || !reasonForReturn) {
      setError('Please complete every field');
      return;
    }

    setSubmitting(true);
    try {
      const res = await base44.functions.invoke('submitUniformRequest', {
        PNumber: identity.PNumber,
        FirstName: identity.FirstName,
        Surname: identity.Surname,
        RequestType: requestType,
        sizing,
        isBootOrder,
        itemName,
        sizeReturning,
        newSizeRequired,
        reasonForReturn,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setStep('done');
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not send your request — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-card border rounded-xl p-8 text-center text-sm text-muted-foreground">
        Loading your details…
      </div>
    );
  }

  if (step === 'done') {
    return (
      <div className="bg-card border rounded-xl p-8 flex flex-col items-center gap-3 text-center">
        <CheckCircle2 className="w-14 h-14 text-emerald-500" />
        <p className="text-lg font-semibold">Request Submitted</p>
        <p className="text-sm text-muted-foreground max-w-sm">
          Your uniform request has been sent to the Detachment Commander for processing.
        </p>
        <Button
          variant="outline"
          className="mt-2"
          onClick={() => {
            setStep('identity');
            setSizing({});
            setIsBootOrder(false);
            setItemName('');
            setSizeReturning('');
            setNewSizeRequired('');
            setReasonForReturn('');
          }}
        >
          Send another request
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-xl p-5 space-y-4">
      {step === 'identity' ? (
        <>
          {linked ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                {personnel.Surname?.[0] || '?'}
              </div>
              <div>
                <p className="font-medium text-sm">{displayName}</p>
                <p className="text-xs text-muted-foreground">{personnel.PNumber} · {personnel.RoleName || personnel.Type}</p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">We couldn't find your record — tell us who you are.</p>
              <div>
                <Label>Personnel Number *</Label>
                <Input className="mt-1" placeholder="e.g. 11634778" value={pNumber} onChange={e => setPNumber(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>First Name</Label>
                  <Input className="mt-1" placeholder="e.g. Alex" value={firstName} onChange={e => setFirstName(e.target.value)} />
                </div>
                <div>
                  <Label>Surname *</Label>
                  <Input className="mt-1" placeholder="e.g. Smith" value={surname} onChange={e => setSurname(e.target.value)} />
                </div>
              </div>
            </>
          )}

          <p className="text-sm text-muted-foreground pt-1">Choose the type of request:</p>
          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => chooseStep('indent')}
              className="flex items-center justify-between p-4 rounded-lg border-2 hover:border-primary hover:bg-primary/5 transition-colors text-left"
            >
              <div>
                <p className="font-semibold text-sm">Initial issue (INDENT)</p>
                <p className="text-xs text-muted-foreground mt-0.5">First uniform — all measurements required</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </button>
            <button
              type="button"
              onClick={() => chooseStep('exchange')}
              className="flex items-center justify-between p-4 rounded-lg border-2 hover:border-primary hover:bg-primary/5 transition-colors text-left"
            >
              <div>
                <p className="font-semibold text-sm">Exchange</p>
                <p className="text-xs text-muted-foreground mt-0.5">Replace an item for a different size</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </>
      ) : step === 'indent' ? (
        <>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Initial INDENT</Badge>
            <button type="button" onClick={() => setStep('identity')} className="text-xs text-muted-foreground underline">Change</button>
          </div>
          <p className="text-xs text-muted-foreground">All measurements are required. Measure in centimetres (cm).</p>

          <div className="grid grid-cols-2 gap-3">
            {SIZING_FIELDS.map(f => (
              <div key={f.key}>
                <Label className="text-xs">{f.label} {f.unit && <span className="text-muted-foreground">({f.unit})</span>} *</Label>
                <Input
                  className="mt-1"
                  placeholder={f.placeholder}
                  value={sizing[f.key] || ''}
                  onChange={e => setSizing(s => ({ ...s, [f.key]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border">
            <span className="text-sm font-medium">Boot Order Required?</span>
            <div className="flex gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setIsBootOrder(true)}
                className={`px-3 py-1 rounded text-xs font-medium border transition-colors ${isBootOrder ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'}`}
              >Yes</button>
              <button
                type="button"
                onClick={() => setIsBootOrder(false)}
                className={`px-3 py-1 rounded text-xs font-medium border transition-colors ${!isBootOrder ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'}`}
              >No</button>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStep('identity')}>Back</Button>
            <Button type="button" disabled={submitting} onClick={() => submit('Initial Indent')}>
              <Send className="w-4 h-4 mr-1" />
              {submitting ? 'Submitting...' : 'Submit Indent'}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Exchange</Badge>
            <button type="button" onClick={() => setStep('identity')} className="text-xs text-muted-foreground underline">Change</button>
          </div>
          <p className="text-xs text-muted-foreground">Please measure for the new item before submitting.</p>

          <div>
            <Label>Item Name *</Label>
            <Input className="mt-1" placeholder="e.g. Smock, Trousers, Shirt" value={itemName} onChange={e => setItemName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Size Returning *</Label>
              <Input className="mt-1" placeholder="e.g. 170/88" value={sizeReturning} onChange={e => setSizeReturning(e.target.value)} />
            </div>
            <div>
              <Label>New Size Required *</Label>
              <Input className="mt-1" placeholder="e.g. 170/96" value={newSizeRequired} onChange={e => setNewSizeRequired(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Reason for Return *</Label>
            <Textarea className="mt-1" rows={3} placeholder="e.g. Grown out of current size" value={reasonForReturn} onChange={e => setReasonForReturn(e.target.value)} />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStep('identity')}>Back</Button>
            <Button type="button" disabled={submitting} onClick={() => submit('Exchange')}>
              <Send className="w-4 h-4 mr-1" />
              {submitting ? 'Submitting...' : 'Submit Exchange'}
            </Button>
          </div>
        </>
      )}

      {step === 'identity' && error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}