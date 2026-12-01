import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button, EmptyState } from '../components/ui';

const NotFound = () => (
  <EmptyState
    icon={Compass}
    title="Page not found"
    description="The page you're looking for doesn't exist or was moved."
    action={
      <Link to="/dashboard">
        <Button>Go to dashboard</Button>
      </Link>
    }
  />
);

export default NotFound;
