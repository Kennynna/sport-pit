import type {Metadata} from 'next';
import Editor from './editor';
export const metadata:Metadata={title:'Управление каталогом',robots:{index:false,follow:false}};
export default function Page(){return <Editor/>}
