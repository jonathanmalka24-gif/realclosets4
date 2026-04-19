import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, ShieldCheck } from "lucide-react";

const messages = [
  {
    name: "Jonah",
    item: "Cream cotton camp shirt",
    text: "Happy to send another tag photo with today's code.",
  },
  {
    name: "Maya",
    item: "Faded black denim jacket",
    text: "I can show the sleeve cuffs in a quick motion clip.",
  },
];

export default function Messages() {
  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Messages</p>
          <h1 className="mt-2 text-3xl font-medium md:text-5xl">Buyer and seller chats</h1>
        </div>

        <div className="space-y-3">
          {messages.map((message) => (
            <Card key={message.name} className="transition-colors hover:bg-muted/30">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{message.name}</p>
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground">{message.item}</p>
                  <p className="mt-2 text-sm">{message.text}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button variant="outline" className="w-full rounded-full">Start a new message</Button>
      </div>
    </Layout>
  );
}