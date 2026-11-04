"use client";
import * as React from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { Button, DisabledReason, Field, Input, NativeSelect, SectionTitle, Switch, Textarea } from "@/components/ui";

export function DesignSystemInteractive() {
  const [on, setOn] = React.useState(true);
  return (
    <>
      <section>
        <SectionTitle>Buttons</SectionTitle>
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            Primary <ArrowRight className="size-4" aria-hidden />
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="coral">Coral</Button>
          <Button variant="dark">Dark</Button>
          <Button variant="danger">
            <Trash2 className="size-4" aria-hidden /> Delete
          </Button>
          <Button variant="link">Text link</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <DisabledReason label="Export CSV" reason="Only a Super Admin can export data." />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="kid">Kid button</Button>
        </div>
      </section>
      <section>
        <SectionTitle>Inputs</SectionTitle>
        <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
          <Field id="ds-name" label="Nickname" hint="We only store a nickname, year group and avatar.">
            <Input placeholder="e.g. Ayaan" />
          </Field>
          <Field id="ds-email" label="Email" error="Please enter a valid email address.">
            <Input defaultValue="sarah@" />
          </Field>
          <Field id="ds-year" label="Year group">
            <NativeSelect defaultValue="5">
              <option value="3">Year 3</option>
              <option value="4">Year 4</option>
              <option value="5">Year 5</option>
            </NativeSelect>
          </Field>
          <div className="flex items-center gap-3 pt-7">
            <Switch checked={on} onCheckedChange={setOn} label="Weekly summary email" id="ds-switch" />
            <label htmlFor="ds-switch" className="text-sm font-semibold text-ink">
              Weekly summary email
            </label>
          </div>
          <Field id="ds-msg" label="Message" className="sm:col-span-2">
            <Textarea placeholder="Type here…" />
          </Field>
        </div>
      </section>
    </>
  );
}
