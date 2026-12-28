import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

export function createPrompter(input: NodeJS.ReadableStream, output: NodeJS.WritableStream) {
  let isHidden = false;
  const visibleOutput = new Writable({
    write(chunk, _encoding, done) {
      if (!isHidden) output.write(chunk);
      done();
    },
  });
  const terminal = createInterface({ input, output: visibleOutput, terminal: true, historySize: 0 });

  return {
    ask: (question: string) => terminal.question(question),
    async askHidden(question: string) {
      const answer = terminal.question(question);
      isHidden = true;
      try {
        return await answer;
      } finally {
        isHidden = false;
        output.write("\n");
      }
    },
    onCancel: (listener: () => void) => terminal.once("SIGINT", listener),
    close: () => terminal.close(),
  };
}
