import type { EncodedPacket } from 'mediabunny';

export function soundtrack(template:string) {
  return 'assets/music/' + (template==='birthday'?'candlelight':'waltz') + '.m4a';
}

export async function loadMusic(template:string, signal:AbortSignal) {
  const response=await fetch(soundtrack(template),{signal});
  if (!response.ok) throw Error('Unable to load the soundtrack.');
  return response.arrayBuffer();
}

// Copy the original AAC samples into the MP4 so the soundtrack does not depend
// on the speed of the device, system volume or an available AAC encoder.
export async function musicTrack(template:string, signal:AbortSignal) {
  const { Input, MP4, BufferSource, EncodedPacketSink, EncodedAudioPacketSource } = await import('mediabunny');
  const input=new Input({formats:[MP4],source:new BufferSource(await loadMusic(template,signal))});
  try {
    const track=await input.getPrimaryAudioTrack();
    const decoderConfig=await track?.getDecoderConfig();
    if (!track || !decoderConfig) throw Error('Unable to read the soundtrack.');
    const packets:EncodedPacket[]=[];
    for await(const packet of new EncodedPacketSink(track).packets()){
      signal.throwIfAborted();
      if(packet.timestamp>=0) packets.push(packet);
    }
    if (!packets.length) throw Error('The soundtrack is empty.');
    const source=new EncodedAudioPacketSource('aac');
    let index=0;
    return {
      source,
      async writeUntil(time:number) {
        while(index<packets.length && packets[index].timestamp<time) {
          await source.add(packets[index],index===0?{decoderConfig}:undefined);
          index++;
        }
      },
    };
  } finally {
    input.dispose();
  }
}
