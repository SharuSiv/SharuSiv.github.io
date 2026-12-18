import { Html } from '@react-three/drei';

const Loader = () => {
  return (
    <Html center>
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-accent" />
    </Html>
  );
};

export default Loader;
