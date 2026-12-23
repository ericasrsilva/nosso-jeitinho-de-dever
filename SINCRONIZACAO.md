# Como ligar a sincronização

Usa o Firebase, do Google. O plano gratuito (Spark) não pede cartão. Leva uns 10 minutos, melhor no computador.

1. **Crie o projeto.** Em https://console.firebase.google.com, crie um projeto. O Google Analytics pode ficar desligado.
2. **Crie os dois acessos.** Em Authentication, ative o método **E-mail/senha**. Na aba **Users**, adicione um usuário para cada pessoa, cada um com sua senha. Copie o **UID** de cada um.
3. **Crie o banco.** Em Firestore Database, crie um banco no **modo de produção**. A região `southamerica-east1` fica em São Paulo.
4. **Proteja o banco.** Na aba **Regras** do Firestore, cole o conteúdo de `firestore.rules`, troque os dois UIDs e publique. Sem isso ninguém consegue abrir as contas. Não use o "modo de teste": ele deixa o banco aberto.
5. **Pegue a configuração.** Em Configurações do projeto > Seus apps, registre um app da **Web** e copie os valores de `firebaseConfig`.
6. **Cole no aplicativo.** Em `config-firebase.js`, troque `null` pelo objeto copiado:

```js
window.FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  appId: "..."
};
```

Depois, cada pessoa abre o aplicativo e entra com o próprio e-mail e senha.

## Bom saber

- Os valores do `firebaseConfig` podem ficar públicos. **Senhas, não**: nunca coloque uma no repositório.
- Se já houver contas lançadas em outra versão, use Ajustes > Fazer backup lá e Ajustes > Restaurar backup aqui, uma vez só.
- Se os dois editarem a mesma dívida no mesmo instante, vale a última gravação. Lançamentos e pagamentos novos nunca se sobrescrevem.
