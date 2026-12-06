'use strict';
const Auth = (() => {
  const key = 'peakgear.session';
  const group = role => role === 'admin' ? 'admins' : 'users';
  function current() {
    const session = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (!session || !['admin', 'user'].includes(session.role)) return null;
    const person = DB.read()[group(session.role)].find(user => user.id === session.id);
    return person ? { role: session.role, person } : null;
  }
  function login(email, password) {
    const db = DB.read();
    for (const role of ['admin', 'user']) {
      const account = db[group(role)].find(person => person.email === email.trim().toLowerCase() && person.password === password);
      if (account) {
        sessionStorage.setItem(key, JSON.stringify({ role, id: account.id }));
        return role;
      }
    }
    throw new Error('The email address or password is incorrect.');
  }
  function unique(db, email, exclude) {
    DB.fail([...db.users, ...db.admins].some(person => person.id !== exclude && person.email === email), 'This email address is already registered.');
  }
  function view(register) {
    return `<section class="auth-panel"><form id="auth-form" class="surface auth-card">
      <p class="eyebrow">PEAKGEAR RENT</p><h1>${register ? 'Create your account' : 'Welcome back'}</h1>
      <p class="text-secondary">${register ? 'Register as a hiker to book gear for your next trip.' : 'Log in to manage your rentals or inventory.'}</p>
      ${register ? UI.field('Full name', 'name') : ''}${UI.field('Email address', 'email', '', 'email')}
      ${register ? UI.field('Phone number', 'phone', '', 'tel') + UI.field('Emergency contact', 'emergency_contact', '', 'tel') : ''}
      ${UI.field('Password', 'password', '', 'password')}
      ${register ? UI.field('Confirm password', 'confirm', '', 'password') : ''}
      <label class="form-check mb-3"><input id="show-password" class="form-check-input" type="checkbox"> Show password</label>
      <p id="auth-error" class="text-danger" role="alert"></p>
      <button class="btn btn-primary w-100">${register ? 'Register' : 'Log in'}</button>
      <p class="mt-3 mb-0 small">${register ? 'Already registered? <a href="login.html">Log in</a>' : 'New to PeakGear? <a href="register.html">Create an account</a>'}</p>
      ${register ? '' : '<details class="mt-3 small"><summary>Demo accounts</summary><div>Hiker · hiker@peakgear.com / Hiker123!</div><div>Admin · admin@peakgear.com / Admin123!</div></details>'}
    </form></section>`;
  }
  function bind(register) {
    document.querySelector('#show-password').onchange = event => {
      document.querySelectorAll('[name="password"], [name="confirm"]').forEach(input => input.type = event.target.checked ? 'text' : 'password');
    };
    document.querySelector('#auth-form').onsubmit = async event => {
      event.preventDefault();
      const button = event.submitter;
      const values = UI.values(event.currentTarget);
      button.disabled = true;
      try {
        if (register) {
          DB.fail(!values.name || !values.phone || !values.emergency_contact, 'Complete all contact fields.');
          DB.fail(values.password.length < 8, 'Use a password with at least eight characters.');
          DB.fail(values.password !== values.confirm, 'The passwords do not match.');
          await DB.change(db => {
            const email = values.email.toLowerCase();
            unique(db, email);
            db.users.push(DB.record({ name: values.name, email, phone: values.phone, emergency_contact: values.emergency_contact, password: values.password }));
          });
        }
        const role = login(values.email, values.password);
        location.href = UI.root + role + '/dashboard.html';
      } catch (error) {
        document.querySelector('#auth-error').textContent = error.message;
        button.disabled = false;
      }
    };
  }
  function profile() {
    const { person, role } = current();
    UI.form('My profile', UI.field('Full name', 'name', person.name) + UI.field('Email address', 'email', person.email, 'email') + UI.field('Phone number', 'phone', person.phone, 'tel') + (role === 'user' ? UI.field('Emergency contact', 'emergency_contact', person.emergency_contact, 'tel') : ''), values => DB.change(db => {
      DB.fail(!values.name || !values.phone || (role === 'user' && !values.emergency_contact), 'Complete all contact fields.');
      values.email = values.email.toLowerCase();
      unique(db, values.email, person.id);
      Object.assign(db[group(role)].find(account => account.id === person.id), values, { updated_at: DB.stamp() });
    }), 'Save profile');
  }
  return { current, view, bind, profile, logout: () => { sessionStorage.removeItem(key); location.href = UI.root + 'index.html'; } };
})();
