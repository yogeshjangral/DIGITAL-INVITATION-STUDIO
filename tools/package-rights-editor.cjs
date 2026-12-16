// Private local VSIX. No marketplace publishing or global workspace scanning.
const fs=require('node:fs');
const {strToU8,zipSync}=require('fflate');
const pkg={
  publisher:'digital-invitation-studio',name:'studio-rights',version:'1.0.0',
  displayName:'Studio copyright alerts',description:'Local rights warnings for Digital Invitation Studio.',
  engines:{vscode:'^1.85.0'},main:'./extension.js',
  activationEvents:['workspaceContains:tools/rights-monitor.cjs'],
  capabilities:{untrustedWorkspaces:{supported:false},virtualWorkspaces:{supported:false}}
};
const manifest=`<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="${pkg.name}" Version="${pkg.version}" Publisher="${pkg.publisher}" />
    <DisplayName>${pkg.displayName}</DisplayName>
    <Description xml:space="preserve">${pkg.description}</Description>
    <Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="${pkg.engines.vscode}" /></Properties>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code" /></Installation>
  <Dependencies/>
  <Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" /></Assets>
</PackageManifest>`;
const types=`<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="js" ContentType="application/javascript" />
  <Default Extension="vsixmanifest" ContentType="text/xml" />
</Types>`;
fs.mkdirSync('out-tsc',{recursive:true});
fs.writeFileSync('out-tsc/studio-rights.vsix',zipSync({
  'extension.vsixmanifest':strToU8(manifest),'[Content_Types].xml':strToU8(types),
  'extension/package.json':strToU8(JSON.stringify(pkg)),
  'extension/extension.js':fs.readFileSync('tools/vscode/extension.js'),
  'extension/binding.json':strToU8(JSON.stringify({root:process.cwd(),node:process.execPath}))
}));
console.log('Built a private VS Code extension bound to this checkout in out-tsc/studio-rights.vsix');
