"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardBody,
  Code,
  Select,
  SelectItem,
  Tab,
  Tabs,
  type Selection,
} from "@heroui/react";

import { LandingPageRenderer } from "@/src/landing/engine/renderer";
import type { DesignPrinciple, MotionPrinciple } from "@/src/landing/engine/types";
import { demoScenarioKeys, getScenarioContext } from "@/src/landing/mocks/sample-schemas";

const designPrinciples: DesignPrinciple[] = [
  "minimal",
  "luxury",
  "editorial",
  "clinical",
  "bold",
  "playful",
  "futuristic",
];

const motionPrinciples: MotionPrinciple[] = [
  "none",
  "subtle",
  "smooth",
  "expressive",
  "cinematic",
];

function readSelection(selection: Selection, fallback: string) {
  return Array.from(selection)[0]?.toString() ?? fallback;
}

export default function LandingEnginePage() {
  const [scenarioKey, setScenarioKey] = useState<(typeof demoScenarioKeys)[number]>("barber");
  const [designPrinciple, setDesignPrinciple] = useState<DesignPrinciple>("luxury");
  const [motionPrinciple, setMotionPrinciple] = useState<MotionPrinciple>("smooth");
  const [tab, setTab] = useState("preview");

  const context = useMemo(
    () => getScenarioContext(scenarioKey, designPrinciple, motionPrinciple),
    [scenarioKey, designPrinciple, motionPrinciple],
  );

  return (
    <div className="min-h-screen px-4 py-6 md:px-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-6">
        <Card className="pitch_glass-panel rounded-[28px] border border-white/60">
          <CardBody className="gap-5 p-5 md:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">
                  schema + renderer demo
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">
                  ai outputs schema. react handles design, motion, and layout.
                </h1>
                <p className="mt-3 text-foreground-600">
                  swap the business, visual system, or motion system and the page re-renders without regenerating JSX.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <Select
                  aria-label="Choose demo business"
                  selectedKeys={[scenarioKey]}
                  items={demoScenarioKeys.map((key) => ({ value: key, label: key }))}
                  onSelectionChange={(selection) =>
                    setScenarioKey(readSelection(selection, scenarioKey) as typeof scenarioKey)
                  }
                  variant="bordered"
                  radius="lg"
                  className="min-w-[180px]"
                >
                  {(item) => <SelectItem key={item.value}>{item.label}</SelectItem>}
                </Select>

                <Select
                  aria-label="Choose design principle"
                  selectedKeys={[designPrinciple]}
                  items={designPrinciples.map((value) => ({ value, label: value }))}
                  onSelectionChange={(selection) =>
                    setDesignPrinciple(readSelection(selection, designPrinciple) as DesignPrinciple)
                  }
                  variant="bordered"
                  radius="lg"
                  className="min-w-[180px]"
                >
                  {(item) => <SelectItem key={item.value}>{item.label}</SelectItem>}
                </Select>

                <Select
                  aria-label="Choose motion principle"
                  selectedKeys={[motionPrinciple]}
                  items={motionPrinciples.map((value) => ({ value, label: value }))}
                  onSelectionChange={(selection) =>
                    setMotionPrinciple(readSelection(selection, motionPrinciple) as MotionPrinciple)
                  }
                  variant="bordered"
                  radius="lg"
                  className="min-w-[180px]"
                >
                  {(item) => <SelectItem key={item.value}>{item.label}</SelectItem>}
                </Select>
              </div>
            </div>

            <Tabs
              selectedKey={tab}
              onSelectionChange={(key) => setTab(String(key))}
              variant="underlined"
              color="primary"
            >
              <Tab key="preview" title="preview" />
              <Tab key="pipeline" title="pipeline" />
              <Tab key="schema" title="schema" />
            </Tabs>

            {tab === "preview" ? (
              <div className="overflow-hidden rounded-[28px] border border-white/60">
                <LandingPageRenderer schema={context.schema} />
              </div>
            ) : null}

            {tab === "pipeline" ? (
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="rounded-[24px] border border-white/70 bg-white/72">
                  <CardBody className="gap-4 p-5">
                    <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">
                      extracted facts
                    </p>
                    <div className="space-y-3 text-sm text-foreground-700">
                      <p><strong>company:</strong> {context.facts.companyName}</p>
                      <p><strong>category:</strong> {context.facts.category}</p>
                      <p><strong>services:</strong> {context.facts.services.join(", ")}</p>
                      <p><strong>missing:</strong> {context.facts.missingData.join(", ") || "none"}</p>
                    </div>
                  </CardBody>
                </Card>

                <Card className="rounded-[24px] border border-white/70 bg-white/72">
                  <CardBody className="gap-4 p-5">
                    <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">
                      creative brief
                    </p>
                    <div className="space-y-3 text-sm text-foreground-700">
                      <p><strong>angle:</strong> {context.creativeBrief.brandAngle}</p>
                      <p><strong>audience:</strong> {context.creativeBrief.audience}</p>
                      <p><strong>voice:</strong> {context.creativeBrief.voice}</p>
                      <p><strong>direction:</strong> {context.creativeBrief.visualDirection}</p>
                    </div>
                  </CardBody>
                </Card>

                <Card className="rounded-[24px] border border-white/70 bg-white/72">
                  <CardBody className="gap-4 p-5">
                    <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">
                      active controls
                    </p>
                    <div className="space-y-3 text-sm text-foreground-700">
                      <p><strong>design principle:</strong> {designPrinciple}</p>
                      <p><strong>motion principle:</strong> {motionPrinciple}</p>
                      <p><strong>preset:</strong> {context.schema.theme.preset}</p>
                    </div>
                  </CardBody>
                </Card>
              </div>
            ) : null}

            {tab === "schema" ? (
              <Card className="rounded-[24px] border border-white/70 bg-[#09111c] text-white">
                <CardBody className="gap-4 p-5">
                  <p className="text-xs uppercase tracking-[0.35em] text-white/55">
                    normalized landing page schema
                  </p>
                  <Code className="overflow-auto whitespace-pre bg-transparent p-0 text-xs text-white/90">
                    {JSON.stringify(context.schema, null, 2)}
                  </Code>
                </CardBody>
              </Card>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
