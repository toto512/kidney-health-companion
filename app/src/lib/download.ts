import { Linking, Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// A byte-order mark at the start tells Excel the file is UTF-8, so accented lab names show correctly.
// Hands the person a text file: a download in the browser, the share sheet on a phone.
export async function saveTextFile(name: string, text: string, mime = 'text/csv', bom = true): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob(bom ? ['\ufeff', text] : [text], { type: mime + ';charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }
  // Phone: needs a native build that includes expo-file-system and expo-sharing (added in PR 42); an older installed build cannot share files.
  // Write a real named file to the cache folder and open the share sheet with it.
  // Plain text sharing is only the fallback when file sharing is not available on the device.
  if (await Sharing.isAvailableAsync()) {
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    file.write(bom ? '\ufeff' + text : text);
    try { await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: name }); }
    finally { try { file.delete(); } catch { /* the cache folder is cleared by the system anyway */ } }
    return;
  }
  await Share.share({ message: text, title: name });
}

export async function openLink(url: string): Promise<void> {
  if (Platform.OS === 'web') { window.open(url, '_blank', 'noopener,noreferrer'); return; }
  await Linking.openURL(url);
}
