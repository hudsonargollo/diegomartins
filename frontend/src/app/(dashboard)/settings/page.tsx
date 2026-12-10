'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { Printer } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const TABS = ['Negócio', 'Agenda', 'Impostos', 'Fidelidade', 'Impressoras'] as const;
type Tab = typeof TABS[number];

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>('Negócio');

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Configurações</h1>
      <div className="flex gap-2 mb-4 border-b border-[var(--border)]">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-3 py-2 text-sm font-medium border-b-2 -mb-px',
              tab === t ? 'border-[var(--primary)] text-[var(--foreground)]' : 'border-transparent text-[var(--muted-foreground)]'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Negócio' && <BusinessSettings />}
      {tab === 'Agenda' && <BookingSettings />}
      {tab === 'Impostos' && <TaxSettings />}
      {tab === 'Fidelidade' && <LoyaltySettings />}
      {tab === 'Impressoras' && <PrinterSettings />}
    </div>
  );
}

function BusinessSettings() {
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    api.get('/settings/business').then((res) => setForm(res.data));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const { data } = await api.put('/settings/business', form);
      setForm(data);
      toast.success('Configurações do negócio salvas');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Falha ao salvar');
    }
  }

  if (!form) return null;

  return (
    <Card className="max-w-lg">
      <CardContent className="pt-4">
        <form onSubmit={save} className="space-y-3">
          <div>
            <Label>Nome da loja</Label>
            <Input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
          </div>
          <div>
            <Label>Endereço</Label>
            <Input value={form.business_address} onChange={(e) => setForm({ ...form, business_address: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Telefone</Label>
              <Input value={form.business_phone} onChange={(e) => setForm({ ...form, business_phone: e.target.value })} />
            </div>
            <div>
              <Label>NIT</Label>
              <Input value={form.gstin} placeholder="NIT / NIE" onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Moeda</Label>
              <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div>
              <Label>UF</Label>
              <Input value={form.state_code} onChange={(e) => setForm({ ...form, state_code: e.target.value })} />
            </div>
          </div>
          <Button type="submit">Salvar</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function BookingSettings() {
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/settings/booking')
      .then((res) => setForm(res.data))
      .catch(() => toast.error('Falha ao carregar a agenda'))
      .finally(() => setLoading(false));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const { data } = await api.put('/settings/booking', form);
      setForm(data);
      toast.success('Agenda salva');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Falha ao salvar');
    }
  }

  if (loading || !form) return <p className="text-sm text-[var(--muted-foreground)]">Carregando...</p>;

  const toggleSlot = (time: string, checked: boolean) => {
    const times = (form.slotTimes || []).slice().sort();
    setForm({
      ...form,
      slotTimes: checked
        ? [...times, time].sort()
        : times.filter((t: string) => t !== time),
    });
  };

  return (
    <form onSubmit={save} className="space-y-4 max-w-lg">
      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="booking_enabled"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            />
            <Label htmlFor="booking_enabled" className="!mb-0">Reservas online ativas</Label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Abrir</Label>
              <Input type="time" value={form.openTime} onChange={(e) => setForm({ ...form, openTime: e.target.value })} />
            </div>
            <div>
              <Label>Fechar</Label>
              <Input type="time" value={form.closeTime} onChange={(e) => setForm({ ...form, closeTime: e.target.value })} />
            </div>
          </div>

          <div>
            <Label>Dias</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {[
                [0, 'Dom'],
                [1, 'Seg'],
                [2, 'Ter'],
                [3, 'Qua'],
                [4, 'Qui'],
                [5, 'Sáb'],
                [6, 'Dom'],
              ].map(([dow, label]) => {
                const checked = (form.openDays || []).includes(dow as number);
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        openDays: checked
                          ? form.openDays.filter((d: number) => d !== dow)
                          : [...form.openDays, dow].sort((a: number, b: number) => a - b),
                      })
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      checked
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Apenas estas opções aparecem para o cliente. Sem dia marcado, o agendamento fica indisponível.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-3">
          <div>
            <Label>Horários disponíveis</Label>
            <p className="text-xs text-[var(--muted-foreground)] mb-2">
              Marque só o que o atendimento abre no dia. Todos os dias marcados usam esta lista.
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[
                '08:00', '09:00', '10:00', '11:00',
                '14:00', '15:00', '16:00', '17:00',
                '18:00', '19:00', '20:00', '21:00',
              ].map((time) => (
                <label
                  key={time}
                  className={`flex items-center justify-center gap-2 rounded-md border px-2 py-2 text-sm cursor-pointer select-none ${
                    (form.slotTimes || []).includes(time)
                      ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                      : 'border-[var(--border)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={(form.slotTimes || []).includes(time)}
                    onChange={(e) => toggleSlot(time, e.target.checked)}
                  />
                  {time}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Intervalo padrão (min)</Label>
              <Input
                type="number"
                min={5}
                step={5}
                value={form.slotInterval}
                onChange={(e) => setForm({ ...form, slotInterval: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Antecedente mínimo (min)</Label>
              <Input
                type="number"
                min={0}
                value={form.leadMinutes}
                onChange={(e) => setForm({ ...form, leadMinutes: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Agendar até (dias)</Label>
              <Input
                type="number"
                min={1}
                value={form.advanceDays}
                onChange={(e) => setForm({ ...form, advanceDays: Number(e.target.value) })}
              />
            </div>
            <div />
          </div>

          {(form.slotTimes || []).length === 0 && (
            <p className="text-xs text-[var(--muted-foreground)]">
              Marque pelo menos um horário para poder salvar.
            </p>
          )}
        </CardContent>
      </Card>

      <Button type="submit" disabled={(form.slotTimes || []).length === 0}>Salvar agenda</Button>
    </form>
  );
}

function TaxSettings() {
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    api.get('/settings/tax').then((res) => setForm(res.data));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const { data } = await api.put('/settings/tax', form);
      setForm(data);
      toast.success('Configurações de impostos salvas');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Falha ao salvar');
    }
  }

  if (!form) return null;

  return (
    <Card className="max-w-lg">
      <CardContent className="pt-4">
        <form onSubmit={save} className="space-y-3">
          <div className="flex items-center gap-2">
            <input type="checkbox" id="tax_registered" checked={form.tax_registered} onChange={(e) => setForm({ ...form, tax_registered: e.target.checked })} />
            <Label htmlFor="tax_registered" className="!mb-0">Contribuinte registrado</Label>
          </div>
          <div>
            <Label>Regime de imposto</Label>
            <Select value={form.tax_scheme} onChange={(e) => setForm({ ...form, tax_scheme: e.target.value })}>
              <option value="regular">Regular</option>
              <option value="composition">Simplificado</option>
            </Select>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Serviços são tributados automaticamente pela alíquota fixa de 5%. Produtos vendidos no balcão usam a alíquota própria de cada produto (veja Serviços).
          </p>
          <Button type="submit">Salvar</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function LoyaltySettings() {
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    api.get('/settings/loyalty').then((res) => setForm(res.data));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const { data } = await api.put('/settings/loyalty', form);
      setForm(data);
      toast.success('Configurações de fidelidade salvas');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Falha ao salvar');
    }
  }

  if (!form) return null;

  return (
    <Card className="max-w-lg">
      <CardContent className="pt-4">
        <form onSubmit={save} className="space-y-3">
          <div className="flex items-center gap-2">
            <input type="checkbox" id="loyalty_enabled" checked={form.loyalty_enabled} onChange={(e) => setForm({ ...form, loyalty_enabled: e.target.checked })} />
            <Label htmlFor="loyalty_enabled" className="!mb-0">Programa de fidelidade ativo</Label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Pontos por R$ 1 gasto</Label>
              <Input type="number" step="0.01" value={form.loyalty_points_per_rs} onChange={(e) => setForm({ ...form, loyalty_points_per_rs: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Valor de resgate por ponto</Label>
              <Input type="number" step="0.01" value={form.loyalty_redeem_value} onChange={(e) => setForm({ ...form, loyalty_redeem_value: Number(e.target.value) })} />
            </div>
          </div>
          <Button type="submit">Salvar</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PrinterSettings() {
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [form, setForm] = useState({ name: '', connection_type: 'usb', ip_address: '', paper_width: '80mm' });

  async function load() {
    const { data } = await api.get('/printers');
    setPrinters(data.printers);
  }

  useEffect(() => {
    load();
  }, []);

  async function addPrinter(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/printers', form);
      toast.success('Impressora adicionada');
      setForm({ name: '', connection_type: 'usb', ip_address: '', paper_width: '80mm' });
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Falha ao salvar');
    }
  }

  async function testPrinter(id: string) {
    try {
      await api.post(`/printers/${id}/test`);
      toast.success('Página de teste enviada');
    } catch {
      toast.error('A impressora não respondeu');
    }
  }

  return (
    <div className="space-y-4 max-w-lg">
      <Card>
        <CardContent className="pt-4 space-y-2">
          {printers.map((p) => (
            <div key={p.id} className="flex items-center justify-between text-sm">
              <div>
                <span className="font-medium">{p.name}</span>{' '}
                <span className="text-[var(--muted-foreground)]">({p.connection_type}{p.is_default === 1 ? ', padrão' : ''})</span>
              </div>
              <button className="underline" onClick={() => testPrinter(p.id)}>Testar impressão</button>
            </div>
          ))}
          {printers.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">Nenhuma impressora configurada</p>}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <form onSubmit={addPrinter} className="space-y-3">
            <div>
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <Label>Tipo de conexão</Label>
              <Select value={form.connection_type} onChange={(e) => setForm({ ...form, connection_type: e.target.value })}>
                <option value="usb">USB</option>
                <option value="network">Rede</option>
                <option value="webusb">WebUSB</option>
              </Select>
            </div>
            {form.connection_type === 'network' && (
              <div>
                <Label>Endereço IP</Label>
                <Input value={form.ip_address} onChange={(e) => setForm({ ...form, ip_address: e.target.value })} required />
              </div>
            )}
            <Button type="submit">Adicionar impressora</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}