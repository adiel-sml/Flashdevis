# Génère les deux modèles d'e-mails Supabase (connexion et inscription) à partir d'une seule mise en page.
import pathlib
ICI = pathlib.Path(__file__).parent
SITE = 'https://flashdevis.opsvera.fr'

def page(titre_cache, titre, intro, bouton, pied):
    return f'''<!doctype html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>{titre}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f3ee;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f5f3ee;">{titre_cache}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f3ee;">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
      <tr><td style="padding:0 4px 20px 4px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="vertical-align:middle;"><img src="{SITE}/icon-192.png" width="36" height="36" alt="" style="display:block;border:0;border-radius:9px;"></td>
          <td style="vertical-align:middle;padding-left:10px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:18px;font-weight:800;color:#111827;letter-spacing:-0.3px;">Flash<span style="color:#f5a800;">Devis</span></td>
        </tr></table>
      </td></tr>
      <tr><td style="background-color:#ffffff;border:1px solid #e4e0d8;border-radius:20px;padding:36px 32px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
        <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:800;color:#111827;letter-spacing:-0.4px;">{titre}</h1>
        <p style="margin:0 0 28px 0;font-size:16px;line-height:1.6;color:#4b5161;">{intro}</p>
        <p style="margin:0 0 10px 0;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#7a808c;">Votre code</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td align="center" style="background-color:#f5f3ee;border-radius:14px;padding:20px 12px;font-family:'SF Mono',Menlo,Consolas,'Courier New',monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#111827;">{{{{ .Token }}}}</td>
        </tr></table>
        <p style="margin:12px 0 30px 0;font-size:14px;line-height:1.5;color:#7a808c;">Tapez ce code dans l’appli FlashDevis. Il est valable une heure.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #ece8df;font-size:0;line-height:0;">&nbsp;</td></tr></table>
        <p style="margin:26px 0 16px 0;font-size:15px;line-height:1.55;color:#4b5161;">Vous utilisez FlashDevis dans le navigateur de cet appareil ? Ce bouton vous connecte directement. Dans l’appli installée sur l’écran d’accueil, tapez plutôt le code ci-dessus.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td align="center" bgcolor="#f5a800" style="border-radius:12px;">
            <a href="{{{{ .ConfirmationURL }}}}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;font-weight:700;color:#111827;text-decoration:none;border-radius:12px;">{bouton}</a>
          </td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:22px 8px 0 8px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#7a808c;">
        <p style="margin:0 0 8px 0;">{pied}</p>
        <p style="margin:0;">Cet e-mail a été envoyé à {{{{ .Email }}}}. Ne le transférez à personne : le code et le lien donnent accès à votre compte.</p>
        <p style="margin:14px 0 0 0;"><a href="{SITE}" style="color:#7a808c;text-decoration:underline;">FlashDevis</a> · Le devis prêt avant de quitter le chantier</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
'''

(ICI / 'connexion.html').write_text(page(
  'Votre code de connexion à FlashDevis', 'Votre code de connexion',
  'Bonjour, voici de quoi vous connecter à FlashDevis. Pas de mot de passe à retenir.',
  'Me connecter dans le navigateur', 'Vous n’avez pas demandé à vous connecter ? Ignorez simplement cet e-mail, votre compte reste protégé.'), encoding='utf-8')
(ICI / 'inscription.html').write_text(page(
  'Bienvenue sur FlashDevis : votre code pour commencer', 'Bienvenue sur FlashDevis',
  'Votre compte est presque prêt. Confirmez votre adresse e-mail pour faire votre premier devis en une minute.',
  'Commencer dans le navigateur', 'Vous n’avez pas créé de compte FlashDevis ? Ignorez cet e-mail, aucun compte ne sera activé.'), encoding='utf-8')
print('connexion.html, inscription.html')
