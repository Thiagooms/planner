import { PassThrough } from "node:stream";
import { expect, it } from "vitest";
import { createPrompter } from "../scripts/prompter";

it("mostra respostas comuns e esconde a senha digitada", async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const prompter = createPrompter(input, output);

  const name = prompter.ask("Nome: ");
  input.write("Pessoa Fictícia\r");
  expect(await name).toBe("Pessoa Fictícia");

  const password = prompter.askHidden("Senha: ");
  input.write("senha-de-teste-123\r");
  expect(await password).toBe("senha-de-teste-123");

  const email = prompter.ask("E-mail: ");
  input.write("pessoa@example.com\r");
  expect(await email).toBe("pessoa@example.com");
  prompter.close();

  const shown = output.read().toString();
  expect(shown).toContain("Senha: ");
  expect(shown).toContain("pessoa@example.com");
  expect(shown).not.toContain("senha-de-teste");
});
