'use client';

import { useEffect, useState } from 'react';

/**
 * Component to inject CSRF token into forms
 * This component adds a hidden input field with the CSRF token to all forms
 */
export default function CSRFTokenProvider() {
  const [csrfToken, setCsrfToken] = useState<string>('');

  useEffect(() => {
    // Fetch the CSRF token from the server
    const fetchCsrfToken = async () => {
      try {
        const response = await fetch('/api/csrf');
        const data = await response.json();
        if (data.csrfToken) {
          setCsrfToken(data.csrfToken);
        }
      } catch (error) {
        console.error('Failed to fetch CSRF token:', error);
      }
    };

    fetchCsrfToken();
  }, []);

  useEffect(() => {
    if (!csrfToken) return;

    // Add CSRF token to all forms as a hidden input
    const addCsrfTokenToForms = () => {
      document.querySelectorAll('form').forEach(form => {
        // Check if the form already has a CSRF token input
        const existingInput = form.querySelector('input[name="csrf_token"]');
        if (existingInput) {
          // Update the value if it exists
          (existingInput as HTMLInputElement).value = csrfToken;
        } else {
          // Create a new input if it doesn't exist
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = 'csrf_token';
          input.value = csrfToken;
          form.appendChild(input);
        }
      });
    };

    // Add CSRF token to forms initially
    addCsrfTokenToForms();

    // Set up a mutation observer to add CSRF token to dynamically added forms
    const observer = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        if (mutation.addedNodes.length) {
          addCsrfTokenToForms();
        }
      });
    });

    // Start observing the document for added nodes
    observer.observe(document.body, { childList: true, subtree: true });

    // Clean up the observer when the component unmounts
    return () => observer.disconnect();
  }, [csrfToken]);

  // Add CSRF token to fetch/axios requests
  useEffect(() => {
    if (!csrfToken) return;

    // Store the original fetch function
    const originalFetch = window.fetch;

    // Override the fetch function to add the CSRF token header
    window.fetch = function(input, init) {
      // Only add the header for same-origin requests
      const url = typeof input === 'string' ? new URL(input, window.location.href) : input instanceof URL ? input : new URL(input.url, window.location.href);
      const isSameOrigin = url.origin === window.location.origin;

      if (isSameOrigin) {
        // Initialize headers if they don't exist
        init = init || {};
        init.headers = init.headers || {};

        // Add the CSRF token header
        init.headers = {
          ...init.headers,
          'x-csrf-token': csrfToken
        };
      }

      // Call the original fetch with the modified init object
      return originalFetch.call(window, input, init);
    };

    // Restore the original fetch function when the component unmounts
    return () => {
      window.fetch = originalFetch;
    };
  }, [csrfToken]);

  // This component doesn't render anything visible
  return null;
}