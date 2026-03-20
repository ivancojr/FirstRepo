'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { workerFetch } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Settings {
  ai_threshold: string;
  ai_model: string;
  business_hours_start: string;
  business_hours_end: string;
  greeting_message: string;
  group_reply_mode: string;
}

async function saveSetting(key: string, value: string) {
  await workerFetch(`/api/settings/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
}

function SettingInput({
  label,
  settingKey,
  value,
  onChange,
  type = 'text',
  min,
  max,
  step,
}: {
  label: string;
  settingKey: string;
  value: string;
  onChange: (key: string, val: string) => void;
  type?: string;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      <Input
        type={type}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(settingKey, e.target.value)}
        onBlur={(e) => saveSetting(settingKey, e.target.value)}
      />
    </div>
  );
}

export default function SettingsPage() {
  const { data, isLoading } = useSWR(
    '/api/settings',
    (url) => workerFetch<Settings>(url)
  );

  const [values, setValues] = useState<Settings>({
    ai_threshold: '0.7',
    ai_model: 'gpt-4o-mini',
    business_hours_start: '08:00',
    business_hours_end: '18:00',
    greeting_message: '',
    group_reply_mode: 'mention_only',
  });

  // Sync server data into local state once loaded
  if (data && !isLoading && values.ai_threshold === '0.7' && data.ai_threshold !== undefined) {
    setValues(data);
  }

  function handleChange(key: string, val: string) {
    setValues((prev) => ({ ...prev, [key]: val }));
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-xl font-semibold">Configurações</h1>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">Configurações</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Inteligência Artificial</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <SettingInput
            label="Limiar de resposta automática (0–1)"
            settingKey="ai_threshold"
            value={values.ai_threshold}
            onChange={handleChange}
            type="number"
            min="0"
            max="1"
            step="0.05"
          />
          <SettingInput
            label="Modelo de IA"
            settingKey="ai_model"
            value={values.ai_model}
            onChange={handleChange}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Horário de Atendimento</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <SettingInput
            label="Início"
            settingKey="business_hours_start"
            value={values.business_hours_start}
            onChange={handleChange}
            type="time"
          />
          <SettingInput
            label="Fim"
            settingKey="business_hours_end"
            value={values.business_hours_end}
            onChange={handleChange}
            type="time"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Mensagem de Boas-vindas</CardTitle></CardHeader>
        <CardContent>
          <Textarea
            rows={4}
            value={values.greeting_message}
            onChange={(e) => handleChange('greeting_message', e.target.value)}
            onBlur={(e) => saveSetting('greeting_message', e.target.value)}
            placeholder="Olá! Como posso ajudar?"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Grupos do WhatsApp</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-1">
            <label className="text-sm font-medium">Modo de resposta em grupos</label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              value={values.group_reply_mode}
              onChange={(e) => handleChange('group_reply_mode', e.target.value)}
              onBlur={(e) => saveSetting('group_reply_mode', e.target.value)}
            >
              <option value="mention_only">Apenas quando mencionado</option>
              <option value="questions">Perguntas dirigidas ao bot</option>
              <option value="all">Todas as mensagens</option>
            </select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
