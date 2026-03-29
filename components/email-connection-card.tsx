"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardBody,
  Chip,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
  useDisclosure,
} from "@heroui/react";
import { CheckCircle2, Mail, PlugZap, Unplug } from "lucide-react";

import { PitchButton } from "@/components/ui/button";
import type { Database } from "@/types/database";

type EmailConnection = Database["public"]["Tables"]["email_connections"]["Row"];

type EmailConnectionCardProps = {
  connection: EmailConnection | null;
  isLoading: boolean;
  isConnecting: boolean;
  onConnect: () => Promise<void>;
  onDisconnect: (connectionId: string) => Promise<void>;
  onSendTest: (connectionId: string) => Promise<void>;
};

function formatConnectedAt(value: string | null) {
  if (!value) return "not connected yet";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function EmailConnectionCard({
  connection,
  isLoading,
  isConnecting,
  onConnect,
  onDisconnect,
  onSendTest,
}: EmailConnectionCardProps) {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [isTesting, setIsTesting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const dailyLimit = useMemo(() => connection?.daily_send_limit ?? 5, [connection]);
  const sentToday = useMemo(() => connection?.emails_sent_today ?? 0, [connection]);
  const remainingToday = Math.max(dailyLimit - sentToday, 0);

  async function handleConnect() {
    await onConnect();
  }

  async function handleSendTest() {
    if (!connection) return;
    setIsTesting(true);
    try {
      await onSendTest(connection.id);
    } finally {
      setIsTesting(false);
    }
  }

  async function handleDisconnect() {
    if (!connection) return;
    setIsDisconnecting(true);
    try {
      await onDisconnect(connection.id);
    } finally {
      setIsDisconnecting(false);
    }
  }

  return (
    <>
      <Card className="pitch_glass-panel rounded-[28px] border border-white/60">
        <CardBody className="gap-5 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-700">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">
                    gmail outreach
                  </p>
                  <h2 className="text-2xl font-semibold">
                    send pitches from your own inbox
                  </h2>
                </div>
              </div>
              <p className="max-w-2xl text-sm text-foreground-600">
                connect one gmail account, send test emails, and keep an eye on your daily send
                room before we build the full outreach flow.
              </p>
            </div>

            <Chip
              color={connection?.is_active ? "success" : "default"}
              variant={connection?.is_active ? "flat" : "bordered"}
              startContent={connection?.is_active ? <CheckCircle2 className="h-4 w-4" /> : null}
            >
              {connection?.is_active ? "connected" : "not connected"}
            </Chip>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white/50 p-4 text-sm text-foreground-600">
              <Spinner size="sm" />
              checking your current gmail connection...
            </div>
          ) : connection ? (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-white/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-foreground-500">email</p>
                <p className="mt-2 font-medium text-foreground-800">{connection.email_address}</p>
              </div>
              <div className="rounded-2xl bg-white/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-foreground-500">
                  connected
                </p>
                <p className="mt-2 font-medium text-foreground-800">
                  {formatConnectedAt(connection.created_at)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-foreground-500">
                  sends left today
                </p>
                <p className="mt-2 font-medium text-foreground-800">
                  {remainingToday} of {dailyLimit}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-foreground-200 bg-white/50 p-5 text-sm text-foreground-600">
              no gmail inbox is connected yet. once you connect, we’ll store the token safely on the
              server and use it for sending.
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <PitchButton
              color="primary"
              radius="full"
              startContent={<PlugZap className="h-4 w-4" />}
              isLoading={isConnecting}
              onPress={handleConnect}
            >
              {connection ? "reconnect gmail" : "connect gmail"}
            </PitchButton>

            <PitchButton
              radius="full"
              variant="bordered"
              isDisabled={!connection}
              isLoading={isTesting}
              onPress={handleSendTest}
            >
              send test
            </PitchButton>

            <PitchButton
              radius="full"
              variant="light"
              color="danger"
              startContent={<Unplug className="h-4 w-4" />}
              isDisabled={!connection}
              onPress={onOpen}
            >
              disconnect
            </PitchButton>
          </div>
        </CardBody>
      </Card>

      <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
        <ModalContent>
          {(close) => (
            <>
              <ModalHeader>disconnect gmail?</ModalHeader>
              <ModalBody>
                <p className="text-sm text-foreground-600">
                  we’ll remove this inbox from pitch and pause sending until you connect it again.
                </p>
              </ModalBody>
              <ModalFooter>
                <PitchButton variant="light" onPress={close}>
                  keep it connected
                </PitchButton>
                <PitchButton
                  color="danger"
                  isLoading={isDisconnecting}
                  onPress={async () => {
                    await handleDisconnect();
                    close();
                  }}
                >
                  disconnect
                </PitchButton>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
