import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeLocalAndRemoteTodos, translateAuthErrorTr } from '../src/utils/syncHelpers.ts';
import { ensureUuid, generateUuid, isValidUuid } from '../src/utils/uuid.ts';

test('generateUuid and ensureUuid produce valid RFC4122 UUIDs', () => {
  const fresh = generateUuid();
  assert.ok(isValidUuid(fresh));

  const legacy = ensureUuid('starter-1');
  assert.ok(isValidUuid(legacy));
  assert.equal(ensureUuid('starter-1'), legacy);
  assert.equal(ensureUuid(fresh), fresh);
});

test('mergeLocalAndRemoteTodos prioritizes remote items and queues local-only items', () => {
  const starterUuid = ensureUuid('starter-1');
  const remoteOnlyUuid = generateUuid();
  const localOnlyUuid = generateUuid();

  const localTodos = [
    {
      id: 'starter-1',
      title: 'Eski yerel başlık',
      category: 'genel',
      priority: 'orta',
      completed: false,
      createdAt: 1000,
    },
    {
      id: localOnlyUuid,
      title: 'Yeni yerel görev',
      category: 'acil',
      priority: 'yuksek',
      completed: false,
      createdAt: 2000,
    },
  ];

  const remoteTodos = [
    {
      id: starterUuid,
      title: 'Buluttan güncellenen başlık',
      category: 'genel',
      priority: 'orta',
      completed: true,
      createdAt: 1000,
      completedAt: 1500,
    },
    {
      id: remoteOnlyUuid,
      title: 'Diğer cihazdan gelen görev',
      category: 'is',
      priority: 'dusuk',
      completed: false,
      createdAt: 3000,
    },
  ];

  const { merged, toUpload } = mergeLocalAndRemoteTodos(
    localTodos,
    remoteTodos,
    ensureUuid
  );
  assert.equal(merged.length, 3);
  assert.equal(toUpload.length, 1);
  assert.equal(toUpload[0].id, localOnlyUuid);

  const syncedStarter = merged.find((t) => t.id === starterUuid);
  assert.equal(syncedStarter?.title, 'Buluttan güncellenen başlık');
  assert.equal(syncedStarter?.completed, true);
});

test('translateAuthErrorTr translates common Supabase Auth errors to Turkish', () => {
  assert.match(translateAuthErrorTr('Invalid login credentials'), /hatalı/i);
  assert.match(translateAuthErrorTr('Email not confirmed'), /doğrulanmamış/i);
  assert.match(translateAuthErrorTr('User already registered'), /zaten/i);
  assert.match(translateAuthErrorTr('Password should be at least 6 characters'), /8 karakter/i);
  assert.match(translateAuthErrorTr('New password should be different from the old password.'), /eski şifrenden farklı/i);
});

test('authorization messages never expose unrecognized provider details', () => {
  const internal = 'internal provider failure: diagnostic context';
  assert.equal(translateAuthErrorTr(internal), 'İşlem tamamlanamadı. Lütfen tekrar dene.');
  assert.equal(translateAuthErrorTr(internal, 'en'), 'Something went wrong. Please try again.');
  assert.match(translateAuthErrorTr(internal, 'tr', 429), /bekleyip tekrar dene/);
  assert.match(translateAuthErrorTr(internal, 'en', 429), /Too many attempts/);
});
