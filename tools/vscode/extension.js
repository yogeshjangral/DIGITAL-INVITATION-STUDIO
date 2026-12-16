const vscode = require('vscode');
const {spawn} = require('node:child_process');
const {createInterface} = require('node:readline');
const path = require('node:path');
const binding = require('./binding.json');

exports.activate = context => {
  const root = vscode.workspace.workspaceFolders?.find(folder =>
    folder.uri.scheme==='file' && path.relative(binding.root,folder.uri.fsPath)==='');
  if (!root || !vscode.workspace.isTrusted) return;
  const output = vscode.window.createOutputChannel('Studio copyright');
  const child = spawn(binding.node,['tools/rights-monitor.cjs','--json'],{
    cwd:binding.root,windowsHide:true,stdio:['pipe','pipe','pipe']
  });
  let disposed=false;
  function failed() {
    if(disposed) return;
    disposed=true;
    void vscode.window.showErrorMessage('Studio copyright monitoring stopped. Run npm run rights:watch to check this project.');
  }
  child.on('error',failed);
  child.on('exit',failed);
  child.stderr.on('data',data=>output.append(data.toString()));
  const lines=createInterface({input:child.stdout});
  lines.on('line',async line=>{
    let messages;
    try { messages=JSON.parse(line); }
    catch { output.appendLine('Unrecognized monitor output. Check npm run rights:status.'); return; }
    for(const item of messages) output.appendLine(item.level.toUpperCase()+'  '+item.file+' — '+item.text);
    const first=messages.find(item=>item.level==='error') || messages.find(item=>item.level==='warning');
    if(!first || disposed) return;
    const extra=messages.length>1?' (+'+(messages.length-1)+' more)':'';
    const action=await vscode.window.showWarningMessage(
      'Copyright warning · '+first.file+' — '+first.text+extra,
      'Show warnings','Review register','Review guide');
    if(disposed || !action) return;
    if(action==='Show warnings') output.show(true);
    else await vscode.window.showTextDocument(vscode.Uri.joinPath(root.uri,
      action==='Review register'?'asset-register.json':'rights/README.md'));
  });
  context.subscriptions.push(output,{dispose(){
    disposed=true;
    lines.close();
    child.kill();
  }});
};
